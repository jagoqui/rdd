# PRD — RDD MCP: servidor MCP de revisión dirigida por recibos

> **Estado:** borrador v0.4 · 2026-12-05 (v0.4: alineado con todas las preguntas resueltas del log; alcance de la v1 y lo que queda para después en [§16](#16-fases)). v0.3: un solo backend `llm-api` y conexión del proveedor por *elicitation* URL; sin *sampling* ni adaptadores por host ([§12](#12-ejecución-de-revisores)).
> **Preguntas abiertas:** [`discovery/questions-log.md`](discovery/questions-log.md)
> **Contexto del cliente:** [`../.agents/README.md`](../.agents/README.md)
> **Proyecto relacionado:** `../mcp-gateway` (gateway que alojará este MCP)
> **Nombres:** el producto se llama "RDD MCP"; el servidor MCP, `rdd`; los esquemas usan el prefijo `rdd.`. Confirmados en [Q01](discovery/questions-log.md#q01): `<ns>` = `rdd`, variable `RDD_ENABLED`.

## 1. Resumen

Queremos un servidor MCP que replique, con fidelidad de comportamiento, el motor de **revisión dirigida por recibos (RDD)** que hoy existe en `assets/`. Ese motor es un binario en Go. El servidor:

- funciona **solo como MCP**: sin binarios propios ni de terceros instalados en el equipo del usuario, salvo el runtime que ya exige el plugin (Node);
- corre en **dos modos con el mismo núcleo**: local por `stdio` (plugin de Claude Code, VS Code/Copilot) y remoto por **Streamable HTTP** dentro del `mcp-gateway`;
- en modo remoto lee el **espejo efímero del workspace** que el gateway mantiene por sesión, y guarda su estado en el repositorio del usuario por un canal de *write-back* del conector, acotado a `<git-common-dir>/<ns>/` ([§11](#11-acceso-remoto-al-workspace));
- **no menciona** al proyecto de origen en código, contratos, rutas, variables, prompts ni documentación. La única excepción posible es el aviso legal de [§15](#15-neutralización-de-marca-y-licencia).

RDD es un ciclo acotado de revisión de un candidato ya terminado: evaluar el riesgo, congelar el candidato, pedir consentimiento, revisar con lentes, refutar, hacer una corrección como máximo, validar, aprobar y quemar la autoridad con un reconocimiento exacto. **No es una puerta de entrega:** commit, push, PR y release siguen la política ordinaria del repositorio.

## 2. Contexto y problema

| Hoy | Problema |
|---|---|
| El motor de referencia es un binario Go con unos 245 archivos en el paquete de transacciones de revisión, contratos v1/v2 versionados y adaptadores por runtime. El harness lo invoca como CLI (`<bin> review ...`). | Depende de un binario instalado en el equipo. No puede vivir en el gateway sin traer el binario y su marca. |
| SinergIA ya tiene un MCP `rdd` (`scripts/rdd/*.mjs`, unas 3 200 líneas, herramienta única `review` con `command:[...]`). Es una reimplementación **simplificada**: no declara conformidad con el binario. Para revisar lanza el CLI `claude` cuando no hay *sampling*. | Le faltan partes del ciclo: recuperación, `staged`, overlay, límites de commits, admisión completa, refutador, validador, etc. Además depende de un CLI del host para los revisores. |
| El gateway decidió: TS/Node LTS (D1, D6), `per-session` (D5), que el usuario no instala nada (D14), túnel con canales tipados hacia el workspace (D4) y MCPs custom instalados como paquetes (D16). | El motor de referencia asume un sistema de archivos y un `git` locales. En el gateway el proceso corre en el servidor y el repositorio está al otro lado del túnel. |

**Oportunidad:** un núcleo único en TypeScript, con fidelidad de comportamiento al motor de referencia, puertos explícitos hacia el repositorio, el almacén de autoridad y los revisores, y adaptadores para el modo local y el modo gateway.

## 3. Objetivos y no objetivos

### Objetivos

- **O1 · Paridad funcional.** El ciclo `review` completo, con los mismos estados, transiciones, códigos de razón, límites e invariantes del motor de referencia ([§6](#6-invariantes-no-negociables), [Anexo A](#anexo-a-mapa-de-verbos)).
- **O2 · Solo MCP.** Toda la funcionalidad, incluida la ejecución de revisores, está disponible por herramientas, recursos y prompts MCP. No hay ningún CLI que el agente tenga que invocar.
- **O3 · Dos transportes, un núcleo.** `stdio` y Streamable HTTP comparten la misma lógica y producen los mismos resultados.
- **O4 · Workspace remoto.** En el gateway, el motor lee el espejo efímero de la sesión y solo escribe en `<git-common-dir>/<ns>/` del equipo del usuario, por el canal de *write-back* del conector.
- **O5 · Sin marca de origen.** Nombres, esquemas, dominios de hash, rutas, variables y prompts son propios.
- **O6 · Contexto del cliente servido por MCP.** El contrato del orquestador, las instrucciones de las lentes y los esquemas se publican como recursos y prompts versionados. Así el harness no necesita un instalador para tenerlos al día ([RF-H](#rf-h--activos-del-harness-por-mcp)).
- **O7 · Agnóstico del cliente.** Funciona con cualquier cliente que implemente el estándar MCP y solo sepa llamar herramientas. No depende de Copilot, VS Code, Claude Code ni de ningún otro host, ni de funciones opcionales o deprecadas del cliente (*sampling*, *roots*). El aislamiento de los revisores lo garantiza el servidor, no el host ([§12](#12-ejecución-de-revisores)).
- **O8 · Calidad verificable.** La arquitectura, el estilo, la cobertura y la seguridad de la cadena de suministro se verifican con herramientas en cada commit, no por convención ([§7.1](#71-estándares-de-ingeniería)).

### No objetivos (v1)

- Instalador, `sync` de activos gestionados del harness, TUI, bundles de exportación e importación y `review-resume`. La telemetría sí entra, solo métricas sin contenido por OTLP ([RF-O](#rf-o--observabilidad)).
- Usar RDD desde CI: lo usa el agente durante el desarrollo, no un pipeline ([Q31](discovery/questions-log.md#q31)).
- Lo que queda para la v1.1 o después está listado en [§16](#16-fases).
- Transportes específicos de hosts que no usamos: el plugin de relé de OpenCode, el relé de Pi y el adaptador de Codex. Quedan como referencia en `.agents/`.
- Migrar estado o mantener alias del MCP `rdd` actual de SinergIA: el nuevo lo reemplaza por completo con el mismo servidor (`rdd`) y la misma herramienta (`review`), y las revisiones abiertas se cierran antes de actualizar ([Q13](discovery/questions-log.md#q13)).
- Interoperar con el estado que haya escrito el binario de referencia. Al renombrar los dominios de hash, las identidades no son compatibles.
- Autorizar entregas. Las puertas siguen siendo informativas (`invalidated/unmanaged`, `disabled/unmanaged`).
- Proteger contra un actor local malicioso con el mismo usuario ([§14](#14-seguridad-y-modelo-de-amenazas)).

## 4. Usuarios y escenarios

| Actor | Escenario |
|---|---|
| Agente orquestador (Claude Code, VS Code/Copilot) | Termina una implementación, ejecuta `assess`; si `review_due` es verdadero, sigue el ciclo solo con los `next_transition` que devuelve el servidor |
| Usuario humano | Responde el sobre de consentimiento, activa o desactiva RDD (`mode`) y decide la entrega |
| Mantenedor | Usa las operaciones de recuperación y disposición con autorización explícita (`recover`, `abandon`, `repair`, `reopen-results`) |
| Gateway | Aloja una instancia `per-session`, le da el espejo efímero del workspace de esa sesión y le abre el canal de *write-back* de estado |

**E1 · Local (Claude Code con plugin):** el cliente abre `rdd` por `stdio` con `--workspace ${CLAUDE_PROJECT_DIR}`. El motor usa el adaptador de sistema de archivos local.

**E2 · Remoto (gateway):** el cliente habla Streamable HTTP con el gateway, que levanta el proceso `per-session`. El motor lee el espejo efímero con el adaptador de sistema de archivos local del servidor, y escribe su estado y pide bloqueos por el canal de *write-back*, que ejecuta el conector en el equipo del usuario.

**E3 · Repositorio cruzado (v1.1):** desde el repositorio A, con autorización explícita del usuario, se revisa un objetivo en el repositorio B. B queda como raíz del ciclo hasta la quema. B se elige por nombre de una lista que publica el servidor, nunca por ruta: en local, dentro de las raíces declaradas con `--allow-root`; en el gateway, entre los workspaces que el conector espeja en la misma sesión. El sobre de consentimiento de START nombra a B ([Q12](discovery/questions-log.md#q12)).

## 5. Ciclo de vida (referencia funcional)

```mermaid
stateDiagram-v2
    [*] --> preflight: status (sin selector)
    preflight --> consent: start --consent relay (medium/high)
    consent --> [*]: declined (no persiste nada)
    consent --> reviewing: start --consent granted
    preflight --> approved: start con 0 lentes (passive)
    reviewing --> reviewing: capture-result (lente admitida)
    reviewing --> refuting: hallazgos severos causados por el candidato
    refuting --> correction_required: corroborated/inconclusive en el set de corrección
    reviewing --> escalated: inconclusive fuera del set de corrección
    reviewing --> validating: sin hallazgos que bloqueen
    correction_required --> validating: capture-correction-plan + corrección acotada (1 máx.)
    validating --> approved: validador dirigido aprueba
    validating --> escalated: el validador rechaza
    approved --> [*]: acknowledge-approved (token exacto) → quema
    reviewing --> invalidated: invalidate (solo si está prístino)
```

- Estados persistidos: `reviewing`, `correction_required`, `validating`, `escalated`, `approved`, `invalidated`. No existe un estado "acknowledged": el reconocimiento **borra** la autoridad y deja solo un hecho de deduplicación.
- Toda la navegación se hace con `next_transition`, que tiene tres tipos: `execute`, `collect` y `stop`. El `forecast` es solo informativo.
- La lista completa de códigos de razón está en el [Anexo B](#anexo-b-códigos-de-razón).

## 6. Invariantes no negociables

| # | Invariante |
|---|---|
| I1 | El candidato se congela como **objetos de árbol git** construidos con un índice temporal. El índice y el worktree reales nunca se modifican. Los bytes del candidato nunca viajan en archivos temporales hacia los revisores. |
| I2 | La identidad del candidato se direcciona por contenido: `kind`, `projection` (si es `staged`), `base_tree`, `candidate_tree` y `paths_digest`, con prefijos de longitud y una etiqueta de dominio versionada. Cómo se declararon los no rastreados no forma parte de la identidad. |
| I3 | Cada linaje tiene un solo registro. Se escribe por compare-and-set sobre su revisión direccionada por contenido, bajo el bloqueo de versión y el bloqueo compartido de mantenimiento, con reemplazo atómico y fsync. Un reintento exacto es idempotente; una revisión esperada obsoleta falla sin mutar nada. |
| I4 | El primer registro es `review/start` con estado `reviewing`. Desde ahí son inmutables el alcance, el nivel, las lentes, la política, el contexto de la solicitud, la escalada, el presupuesto y el runtime. |
| I5 | El nivel de riesgo sale **solo de la evidencia**, nunca del tamaño: señales o rutas calientes dan `high`; contenido pasivo probado da `passive` (0 lentes); lo demás es `medium` (1 lente). La escalada solo sube el nivel, y el nivel tiene que poder explicarse con sus razones. |
| I6 | Un resultado de revisor se admite solo contra el `subject_hash` y la revisión de fase exactos. Exige cobertura completa del manifiesto y rechaza campos desconocidos. Un hallazgo causal sin prueba sobre líneas cambiadas baja a `unknown`. Una admisión fallida no consume el slot. |
| I7 | Solo los hallazgos severos, causados por el candidato e inferenciales (o deterministas, si el runtime puede refutar) entran en **un único lote** de refutación. Un `inconclusive` fuera del set de corrección escala. |
| I8 | Se permite **una sola corrección** acotada, con presupuesto `min(200, ceil(líneas/2))` y un piso de 2. El validador dirigido se liga al hash de la solicitud y al objetivo de la corrección. Un fallo escala; se permiten hasta 3 intentos `inconclusive`. |
| I9 | Al aprobar se publica un token aleatorio de 256 bits, de forma atómica con el estado `approved`. El reconocimiento verifica linaje, objetivo, revisión y token en tiempo constante, escribe el hecho de deduplicación y borra la autoridad. |
| I10 | El modo está activo por defecto y se resuelve en tres niveles: global, workspace y clon ([RF-M](#rf-m--modo)). Cualquier OFF gana, ningún nivel puede reactivar lo que otro apagó y un modo que no se puede resolver cuenta como OFF. Los verbos que mutan se niegan mientras está apagado; las lecturas y `validate` siguen disponibles. |
| I11 | Las puertas y `validate` nunca autorizan ni bloquean una entrega. |
| I12 | La evidencia nunca se trunca: un candidato demasiado grande se rechaza antes de crear autoridad. |
| I13 | El llamador enruta **solo** con `next_transition`, usando los tokens exactos. Habilitar RDD nunca equivale a consentir un candidato. |

## 7. Arquitectura propuesta

Núcleo hexagonal en TypeScript. El dominio no conoce MCP, ni el túnel, ni el sistema de archivos.

**Pila ([Q04](discovery/questions-log.md#q04)):** TypeScript sobre Node 24 LTS como mínimo, APIs web estándar y el SDK oficial de MCP, igual que el gateway (D1, D6). Dependencias con pnpm, nunca npm, con los scripts de build apagados salvo los aprobados en `allowBuilds` (D32). El paquete se publica en el registro npm compilado a JS; en desarrollo y pruebas se ejecuta TS directo.

```mermaid
flowchart LR
    subgraph Transports
      STDIO[stdio]
      HTTP[Streamable HTTP]
    end
    subgraph MCP_Surface[MCP surface]
      TOOLS[tools]
      RES[resources]
      PROMPTS[prompts]
    end
    subgraph Core[Core: review engine]
      APP[use cases: mode, assess, status, start, capture-*, acknowledge, recover...]
      DOM[domain: risk, snapshot identity, state machine, admission, causality, budgets]
    end
    subgraph Ports
      REPO[RepositoryPort]
      STORE[AuthorityStorePort]
      LOCK[LockPort]
      REV[ReviewerBackendPort]
      CFG[SettingsPort]
      SYS[Clock/Random/Hash]
    end
    subgraph Adapters
      LFS[local fs + git objects in JS]
      TUN[gateway: session mirror + state write-back]
      LLM[stateless LLM API: OpenAI-compatible, user credential]
    end
    STDIO --> MCP_Surface
    HTTP --> MCP_Surface
    MCP_Surface --> APP --> DOM
    APP --> REPO & STORE & LOCK & REV & CFG & SYS
    REPO --> LFS & TUN
    STORE --> LFS & TUN
    LOCK --> LFS & TUN
    REV --> LLM
```

| Puerto | Responsabilidad | Adaptador local | Adaptador gateway |
|---|---|---|---|
| `RepositoryPort` | Identidad del repositorio (`git common dir`, worktree), lectura del índice, objetos, refs, estado del worktree, hash de blobs y escritura de árboles en un almacén de objetos | Implementación git en JS sobre `fs`, sin binario `git` (decidido en [Q05](discovery/questions-log.md#q05)) | La misma implementación sobre un sistema de archivos virtual que viaja por el canal `workspace` |
| `AuthorityStorePort` | Registros de linaje, artefactos admitidos, hechos de consumo, override del modo por clon | Archivos bajo `<git-common-dir>/<ns>/...` | Las mismas rutas en el equipo del usuario, por el canal de *write-back*, con escritura atómica que ejecuta el conector |
| `LockPort` | Bloqueo de versión exclusivo y bloqueo de mantenimiento compartido/exclusivo, con timeout | `flock`/`LockFileEx` o un archivo de bloqueo con PID | Lease que otorga el conector, con expiración ([Q07](discovery/questions-log.md#q07)) |
| `ReviewerBackendPort` | Ejecutar un rol (lente, refutador, validador) sobre el contexto inmutable y devolver bytes crudos | Llamada sin estado a una API LLM (`llm-api`) | La misma llamada, hacia el `llm-gateway` ([§12](#12-ejecución-de-revisores), [Q09](discovery/questions-log.md#q09)) |
| `SettingsPort` | Modo global, variable por workspace y anulación por clon | `RDD_ENABLED` o `~/.<ns>/state.json` (global), `<carpeta>/settings.json` (workspace) y `<git-common-dir>` (clon) | Valores `settings` que entrega el gateway (D17: global del dashboard y `<carpeta>/settings.json` del workspace) y anulación por clon por el canal de *write-back* |

**Por qué git en JS:** la condición "sin binarios extras" y el hecho de que en el gateway el proceso corra lejos del repositorio impiden usar `git` como subproceso sobre el workspace. Una implementación en JS (por ejemplo *isomorphic-git*, con licencia MIT; [Q05](discovery/questions-log.md#q05)) lee y escribe objetos a través de una interfaz de sistema de archivos que podemos inyectar, ya sea local o remota.

### 7.1 Estándares de ingeniería

**Decisión (2026-12-05):** todo el código, desde F1, cumple estos estándares, y el código de F0 se migra a ellos. La referencia de organización es el proyecto `app-builder`, adaptado a un servidor Node sin interfaz. Los criterios son los mismos que aplican las cuatro lentes de RDD (riesgo, resiliencia, legibilidad y confiabilidad), así que el código se escribe para pasar su propia revisión.

#### Arquitectura

- *Screaming architecture*: la primera carpeta de `src/` nombra capacidades del dominio, no tecnologías. Por ejemplo: `review/` (ciclo de vida), `assessment/`, `mode/`, `snapshot/` (congelado del candidato) y `reviewer/` (ejecución de roles), más `shared/` para lo transversal.
- Hexagonal (puertos y adaptadores) con capas de *clean architecture* dentro de cada capacidad. Las capas son `domain`, `application` (casos de uso y puertos), `infrastructure` (adaptadores salientes) y `presentation` (la superficie MCP, el adaptador entrante).
- Las dependencias solo apuntan hacia adentro: `domain` no importa nada externo; `application` importa `domain`; `infrastructure` importa `application` y `domain`; `presentation` importa las tres. Entre capacidades solo se cruza a través de `shared` o de un puerto. Una regla de lint lo verifica.
- *Feature slicing* dentro de cada capa: una carpeta por unidad, con su prueba al lado (`snapshot/domain/identity/identity.ts` y `snapshot/domain/identity/__test__/identity.test.ts`).
- Patrones de diseño solo donde resuelven un problema real: *ports and adapters* para FS, LLM, bloqueos y ajustes; *state machine* explícita para el ciclo de vida; *strategy* para los backends de revisor; *factory* para componer adaptadores en el arranque (raíz de composición única); *result types* tipados en lugar de excepciones en el dominio.

#### Código

- TypeScript estricto: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`, `noUncheckedSideEffectImports`, `erasableSyntaxOnly`, `verbatimModuleSyntax` e `isolatedModules`. No se usan aserciones `as` (salvo `as const`); se estrecha el tipo o se usa `satisfies`.
- Nombres: archivos y carpetas en *kebab-case* con sufijo semántico (`.use-case.ts`, `.port.ts`, `.adapter.ts`, `.model.ts`, `.schema.ts`, `.constants.ts`, `.mock.ts`). Tipos e interfaces en *PascalCase*, variables y funciones en *camelCase* y constantes exportadas en *CONSTANT_CASE*. Funciones como *arrow functions*. Sin archivos `index` ni *barrels*.
- Límites: 200 líneas por archivo, 80 por función, complejidad cognitiva 20, profundidad 3 y 3 *callbacks* anidados. Un archivo exporta una unidad.
- Comentarios al mínimo: el código se explica con nombres y funciones cortas. Solo se admite un comentario cuando documenta una restricción externa que el código no puede expresar (por ejemplo, el comportamiento de git que se replica) o una supresión de lint con su motivo.
- Alias de imports: *subpath imports* nativos de Node (`"imports": { "#*": "./src/*" }` en `package.json`), que funcionan igual en Node, TypeScript, Vitest y el paquete publicado sin plugins de alias. Los imports relativos profundos (`../../`) están prohibidos.

#### Calidad automatizada

Configuración en `config/<herramienta>/`; los archivos de la raíz solo la referencian.

- Biome: formato (2 espacios, `lf`, 120 columnas, comillas simples) y lint (recomendadas más convención de nombres, complejidad, largo de archivo, `useImportType`, `noConsole`, `useThrowOnlyError` e imports profundos).
- ESLint: lo que Biome no cubre. Nombres de archivos y carpetas (`eslint-plugin-check-file`, sin `index`, pruebas en `__test__/`), límites de función y profundidad, sintaxis prohibida (`as`) y una regla propia de fronteras hexagonales entre capas y capacidades.
- markdownlint-cli2 para la documentación.
- Husky con lint-staged:
  - `pre-commit`: Biome, ESLint y markdownlint sobre lo preparado, chequeo de tipos y las pruebas relacionadas.
  - `commit-msg`: commitlint con Conventional Commits.
  - `pre-push`: la suite completa con cobertura y `pnpm audit`.
- La CI repite las mismas comprobaciones que los hooks.

#### Pruebas

Pirámide; detalle en [§17](#17-estrategia-de-pruebas).

- Vitest para todo. Cada prueba unitaria va en `__test__/` junto a la unidad que prueba, así se ve qué está probado y qué no. Cada prueba cubre solo su unidad y reemplaza a sus colaboradores con dobles.
- Los dobles, *fixtures* y fábricas van en `src/testing/` (`mocks/`, `fixtures/`) y solo se importan desde pruebas.
- Cobertura con v8 y umbrales del 100 % en sentencias, ramas, funciones y líneas para `domain`, `application` e `infrastructure`. Se excluyen solo tipos, puertos y constantes.
- Integración contra git real en directorios temporales (el oráculo de F0), contrato contra los JSON Schemas, e2e con un cliente MCP del SDK oficial por `stdio` y HTTP, pruebas basadas en propiedades (`fast-check`) para los parsers, y pruebas de mutación (Stryker) sobre `domain`. Testing Library aplica solo cuando exista interfaz (F4).

#### Entrega

- Versionado semántico con tags `vX.Y.Z` y `CHANGELOG.md` generados desde Conventional Commits (release-please en CI).
- El paquete se puede ejecutar con `npx` o `pnpm dlx` sin instalarlo: tiene `bin` con *shebang*, un `dist/` empaquetado, la lista `files` explícita y publicación con *provenance* desde CI.

#### Seguridad de la cadena de suministro (pnpm)

- Solo pnpm, fijado con `packageManager` vía corepack, `engines` estricto y `pnpm install --frozen-lockfile` en CI.
- Scripts de instalación bloqueados salvo una lista explícita; edad mínima de versión antes de instalarla; sin dependencias por git ni URL; dependencias con versión exacta.
- `pnpm audit` en `pre-push` y CI, y actualizaciones automáticas revisadas en PR (Renovate o Dependabot).
- Sin secretos en el código ni en los logs, y publicación solo desde CI con 2FA.

## 8. Superficie MCP

### 8.1 Herramientas

**Decisión (Q03, 2026-12-04):** una sola herramienta canónica `review`, que recibe `command: string[]` con los tokens ordenados del verbo. Es el mismo contrato que ya consume el harness de SinergIA. Así, los `next_transition.arguments` que devuelve el servidor se ejecutan tal cual, sin reconstruirlos. Además se publican **herramientas tipadas de solo lectura** (`review_mode_status`, `review_capabilities`, `review_assess`), que son más fáciles de descubrir para los clientes.

| Herramienta | Entrada | Notas |
|---|---|---|
| `review` | `{ command: string[] }` | Acepta todos los verbos del [Anexo A](#anexo-a-mapa-de-verbos). Valida los flags por verbo y rechaza los que no conoce. |
| `review_mode_status` | `{}` | Solo lectura |
| `review_status` | `{ lineage? }` | Solo lectura; ejecuta `status`. Es la única herramienta que enlaza la vista opcional de F4 (`ui://rdd/status-view.html`), y solo ante un host con MCP Apps |
| `review_capabilities` | `{ contract? }` | Solo lectura |
| `review_assess` | `{ base_ref?, committed_only?, escalate_item?, escalate_reason?, ... }` | Solo lectura; devuelve `rdd.review-assessment/v1` |

Reglas:

- **No se acepta `--cwd` del cliente.** El workspace lo fija el arranque (`--workspace` en modo local, la sesión en el gateway). Para repositorios cruzados se usa un selector explícito que el servidor resuelve a una raíz canónica dentro de lo permitido ([Q12](discovery/questions-log.md#q12)).
- Las salidas son JSON con los mismos campos que el motor de referencia, con los esquemas renombrados ([§9](#9-contratos-y-esquemas)). Un fallo devuelve el sobre `rdd.review-integration.failure/v2` con `isError: true`.
- Los comandos renderizados dentro de `next_transition` usan el mismo formato de tokens (`operation` + `arguments[].token`), sin nombre de binario.

### 8.2 Recursos y prompts

| URI / nombre | Contenido |
|---|---|
| `rdd://contract/orchestrator` | Contrato de ejecución de la revisión para el orquestador; uno solo para todos los clientes y única fuente de verdad ([Q29](discovery/questions-log.md#q29)) |
| `rdd://contract/verification-gate` | Puerta de verificación delegada (variantes con RDD y solo ODD) |
| `rdd://schemas/{name}` | JSON Schemas del contrato v2 y de los resultados de revisor, refutador y validador |
| `rdd://assets/digest` | Digest de los activos publicados (también va en la cabecera del contrato); `status` y `start` lo comparan con `--contract-digest` opcional ([Q15](discovery/questions-log.md#q15)) |
| prompt `rdd-orchestrator` | El mismo texto del contrato, para clientes que muestran prompts; ningún harness copia el texto |
| *MCP App* (opcional, después de la v1) | Vista de estado (fase, lentes, hallazgos) que lee lo mismo que `status`; los clientes sin soporte no pierden nada ([Q33](discovery/questions-log.md#q33)) |

## 9. Contratos y esquemas

Se renombran todos los identificadores. La estructura, los campos, los enums y las versiones se conservan.

| Origen (genérico) | Destino provisional |
|---|---|
| `<marca>.review-integration/v1`, `/v2` | `rdd.review-integration/v1`, `/v2` |
| `...status/v9`, `start/v4`, `consent/v3`, `capabilities/v2.6`, `failure/v2` | `rdd.review-integration.status/v9`, etc. |
| `<marca>.review-assessment/v1`, `review-acknowledged/v1`, `review-gate-result/v1`, `rdd-mode-status/v1` | `rdd.*` con la misma versión |
| `https://<marca>.dev/schema/review/{reviewer,refuter,validator}/v1` | `https://rdd.local/schema/<nombre>/v<N>.json`, por ejemplo `https://rdd.local/schema/review/reviewer/v1.json`. Es un identificador que no se resuelve y no depende de dónde esté alojado el repositorio; si algún día se publican los esquemas, se agrega un alias sin cambiar el `$id` ([Q02](discovery/questions-log.md#q02)) |
| Dominios de hash (`review-snapshot/v3`, `paths/v1`, `review-state/v2`, `review-capture-phase/v1`, `review-artifact-subject/v2`) | `rdd.*`, como **nuevo espacio de identidades** |
| Marcadores de prompt `<MARCA>_REVIEW_BINDING`, `_CONTEXT`, `_INSTRUCTION`, `_RESULT_SCHEMA`, `_PATCH`... | `RDD_REVIEW_*` |

Las copias neutralizadas de los esquemas y fixtures están en `.agents/reference/contracts/v2/` y sirven como **oráculo de pruebas de contrato**.

## 10. Persistencia

Se conserva la disposición del motor de referencia, con el espacio de nombres `<ns>` (provisional: `rdd`).

```text
<git-common-dir>/<ns>/
  review-transactions/v2/LOCK
  review-transactions/v2/<lineage>/review-state.json        # {schema, revision, state}
  review-transactions/v2/<lineage>/artifacts/...            # admitted results (≤ 6 × 4 MiB)
  review-transactions/terminal-consumption/v1/<sha256>.json # dedup fact after the burn
  review-transactions/effect-markers/v1/<lineage>
  review-mode/rar-authority/v1/rdd-mode/gen-%010d.json      # clone-local off-only override
  review-mode/rar-authority/v1/rdd-mode/asked.json          # consent latch
  REVIEW-MAINTENANCE.lock
~/.<ns>/state.json                                          # global level: rdd_mode, rdd_mode_recorded_at
<worktree>/.platform-agentic/settings.json                  # workspace level, read-only for the MCP
```

- Los IDs de linaje cumplen `^[a-z0-9]+(?:-[a-z0-9]+)*$` y miden como máximo 128 bytes.
- La escritura atómica es: archivo temporal, fsync, rename y fsync del directorio. En modo gateway la ejecuta **el conector**, como una sola operación del canal de *write-back* ([§11](#11-acceso-remoto-al-workspace)).
- **Diferencia con la documentación de referencia:** la documentación dice que "no sobrevive ninguna lápida", pero el código conserva el hecho de deduplicación `terminal-consumption`. Replicamos el **código** ([Q19](discovery/questions-log.md#q19), brecha C1 del [Anexo C](#anexo-c-brechas-entre-documentación-y-código-de-referencia)).
- **Retención ([Q32](discovery/questions-log.md#q32)):** igual que la referencia. `abandon`/`release` deja un registro terminal mínimo (linaje, estado y fecha) y descarta la evidencia congelada y los hallazgos; una autoridad `escalated` se conserva completa hasta que el mantenedor disponga. No hay limpieza automática en la v1.
- No hay ubicación legada (`review-transactions/rar-authority/...`): sin interoperabilidad, no hace falta.
- **En el gateway**, `~/.<ns>/state.json` no existe: el modo global sale de la configuración del usuario en el dashboard (D17, `global-off-wins`) ([Q16](discovery/questions-log.md#q16)).

## 11. Acceso remoto al workspace

**Cambio de base (2026-12-04):** el gateway midió que un sistema de archivos remoto sin caché no es viable (`git status` tardaría unos 53 s con 30 ms de RTT, spike G6) y adoptó un **espejo efímero por sesión** (spike G8). El conector copia el workspace, incluido `.git`, a un directorio temporal del servidor, en una sola dirección, y lo mantiene con deltas. RDD se adapta así ([Q07](discovery/questions-log.md#q07)):

| Qué | Cómo |
|---|---|
| Lectura de fuentes y git | Del espejo, con el adaptador de sistema de archivos local del servidor y el motor git en JS ([Q05](discovery/questions-log.md#q05)). Es casi tan rápido como en local (`git status` 24–34 ms contra 15 ms) |
| Frescura | `assess` y START exigen un espejo al día con el worktree del usuario. Si el gateway informa desfase, el servidor pide una sincronización y, si no llega, responde un `stop` tipado antes de congelar. Nunca congela una copia vieja |
| Estado de RDD | La fuente de verdad es `<git-common-dir>/<ns>/**` **en el equipo del usuario**, igual que en modo local, así que ambos modos comparten estado. Ese subárbol no se lee del espejo: se lee y se escribe solo por el canal de *write-back* |
| Canal de *write-back* | Lo ejecuta el conector, acotado a `<git-common-dir>/<ns>/**`: `read`, `writeAtomic(path, bytes)`, `rename`, `mkdir -p`, `unlink` y `rmdir` recursivo |
| Objetos congelados | Se escriben en el almacén privado `<git-common-dir>/<ns>/objects` del equipo del usuario ([Q06](discovery/questions-log.md#q06)). El servidor puede mantener una copia en el espejo mientras dura la sesión, pero no la persiste |
| Bloqueos | `lock.acquire(path, mode: exclusive\|shared, ttl)`, `renew` y `release` por el canal. El conector los respalda con bloqueos reales del sistema operativo, así que conviven con una instancia local (`stdio`) sobre el mismo repositorio |
| Prohibido | Ejecutar comandos, escribir fuera de `<ns>/**`, seguir symlinks hacia afuera |
| Integridad | Cada respuesta del canal trae el hash del contenido; el motor verifica los objetos git por su SHA |

- **Ventaja de seguridad del motor en JS:** el gateway comprobó que un `core.fsmonitor` en un `.git/config` hostil ejecuta comandos con `git status`. RDD nunca invoca el binario `git` ni lee configuración ejecutable, así que no le aplica.
- **Dueño del protocolo ([Q30](discovery/questions-log.md#q30)):** el gateway define el canal de *write-back* y los bloqueos como capacidad genérica en su paquete `tunnel-protocol/`; RDD lo consume y le aporta estos requisitos como issue. Mientras no exista, RDD usa `AuthorityStorePort` y `LockPort` con adaptador local y un adaptador `tunnel` falso para pruebas.
- **Pendiente del gateway que afecta a RDD:** la subida en trozos de los *packfiles* grandes y respetar `.gitignore` en el espejo (spike G8, "Falta").

**Manifiesto ilustrativo del gateway:**

```yaml
name: rdd
kind: mcp
transport: stdio
isolation: per-session
client-access:
  workspace:
    mirror: true                         # ephemeral per-session copy, read-only for rdd
    write-back: ["<git-common-dir>/rdd/**"]   # state + private object store (Q06, Q07)
    locks: true
settings:
  - key: enabled
    type: boolean
    default: true
    levels: [global, workspace]
    policy: global-off-wins
```

## 12. Ejecución de revisores

### 12.1 Principio: el aislamiento lo garantiza el servidor

La calidad de RDD depende de que cada revisor (lente, refutador, validador) arranque **sin memoria, sin transcripción, sin herramientas y sin el contexto del agente que escribió el cambio**. El motor de referencia lo consigue lanzando el CLI de cada host como subproceso limpio (`claude --print --tools ""` en un directorio vacío, `codex exec`, una *Task* de OpenCode o el relé de Pi). Por eso solo funciona con los hosts que tienen un adaptador compilado y los demás quedan "dormidos".

Este PRD cambia el enfoque: **una llamada sin estado a una API LLM ya es un proceso aislado por construcción.** El servidor arma el prompt completo a partir del árbol congelado, lo envía como una única petición y recibe bytes crudos. El modelo no ve nada que el servidor no le haya puesto. No hace falta que el host sepa lanzar subagentes, así que cualquier cliente MCP sirve (O7).

**Hallazgo que fuerza el cambio (2026-12-04):** la especificación MCP `2026-07-28` **depreca** *sampling* (SEP-2577) y recomienda a los servidores "integrarse directamente con las API de los proveedores LLM". También depreca *roots*. Ambas siguen funcionando al menos hasta la primera revisión publicada a partir del 2027-07-28. Además, según una fuente secundaria (noviembre de 2026; por confirmar con cada proveedor), las guías MCP de Claude Code, Codex y Cursor no documentan soporte de *sampling*. Basar el revisor en *sampling* ataría RDD a unos pocos clientes y a una función en retirada.

El SEP-2577 explica la deprecación por poca adopción, complejidad de implementación y riesgo de *prompt injection* y de fuga de datos. También rechaza de forma explícita mover *sampling* a una extensión, y ninguna extensión oficial (Apps, Tasks, Skills, Server Cards, Events) le da completions al servidor. **Conclusión: el estándar MCP ya no ofrece ninguna forma de que un servidor use el modelo o la suscripción del host.** Las alternativas que quedan (adaptadores por CLI de cada host, relés de subagentes) dependen de un host concreto y hay que mantenerlas en cada versión, así que se descartan ([Q09](discovery/questions-log.md#q09)).

### 12.2 Backend del revisor y conexión del proveedor

**Un solo backend, `llm-api`, en local (`stdio`) y en el gateway.** Cada rol es una petición sin estado: sin herramientas (`tools` vacío), sin historial y sin memoria ni configuración del host. El modelo solo recibe el prompt que materializa el servidor. No hay *sampling*, relé del host ni adaptadores por CLI.

- **Un solo protocolo:** la API compatible con OpenAI (`/chat/completions`). La exponen el `llm-gateway`, LiteLLM, vLLM, Ollama y OpenRouter, y varios proveedores la ofrecen en modo compatible (hay que confirmarlo proveedor por proveedor; [Q10](discovery/questions-log.md#q10)). El proveedor se elige con `base_url` y el modelo por rol, no con código nuevo. Por defecto se acepta cualquier endpoint que conecte el usuario; si la organización define en el nivel global una allowlist de `base_url` y modelos, solo se aceptan esos, y un endpoint fuera de la lista se rechaza con el `stop` tipado antes de enviar nada ([Q10](discovery/questions-log.md#q10)). Así se puede revisar con un modelo distinto del que escribió el código.
- **Requisitos de aislamiento (verificables en pruebas):** la petición no incluye herramientas, ni mensajes previos, ni instrucciones del sistema del host. El modelo y la temperatura quedan congelados en la autoridad al hacer START (I4).
- **Modelo por rol ([Q25](discovery/questions-log.md#q25)):** cada rol (lente, refutador, validador) configura `model` y, opcionalmente, `reasoning_effort`, que solo se envía si el proveedor lo acepta. Basta un valor por defecto para todos los roles. Lo que se congela en la autoridad es lo que se ejecuta. El revisor nunca lee el worktree vivo, solo el contexto que el servidor materializa del árbol congelado.
- **Credenciales:** las administra el servidor. El agente nunca las ve ni las pasa en argumentos de herramientas, y nunca se usan las credenciales del cliente MCP.

**Conexión del proveedor sin configuración manual (plug & play):**

| Situación | Mecanismo estándar | Resultado |
|---|---|---|
| Gateway | La credencial del usuario viaja en *passthrough* por headers desde el conector (D3) y el servidor no la persiste ni la registra | El usuario la conecta una sola vez y queda en su llavero |
| Local, ya hay credencial (llavero del sistema operativo, D8, o variable de entorno) | — | Revisa directamente |
| Local, sin credencial y el cliente declara *elicitation* en modo URL | *Elicitation* URL: el servidor abre una página local propia para hacer OAuth con el proveedor o capturar la clave. La spec la define para flujos de credenciales de terceros: el secreto no pasa por el cliente | Se conecta una vez y queda guardada |
| Local, sin credencial y el cliente no soporta el modo URL | El resultado de la herramienta devuelve un `stop` tipado `reviewer_backend_unavailable` con el mismo enlace, y el agente se lo muestra al usuario | Mismo flujo, solo con herramientas |

- **Prohibido** pedir la clave con *elicitation* en modo formulario: la spec lo prohíbe para contraseñas, API keys y tokens.
- El servidor verifica que quien completa el flujo es el mismo usuario de la sesión, como exige la spec para el modo URL.
- La revisión **no** usa la suscripción del host: consume la credencial que conectó el usuario, en local y en el gateway ([Q10](discovery/questions-log.md#q10)).

**Compatibilidad por cliente (solo requiere herramientas MCP):**

| Cliente | Herramientas | Workspace | Conexión del proveedor |
|---|---|---|---|
| VS Code, harness local | ✅ | `--workspace ${workspaceFolder}` | *Elicitation* URL o el enlace en el resultado de la herramienta |
| SDK de Copilot | ✅ `mcpServers` con stdio y HTTP/SSE | `workingDirectory` (`cwd`) de la entrada stdio | Enlace en el resultado de la herramienta. El SDK tiene *elicitation* en modo formulario comprobada, pero no hay evidencia del modo URL |
| Copilot CLI, Claude Code, OpenCode, Codex, Cursor y otros | ✅ | `--workspace` o el directorio del proceso | *Elicitation* URL si la declaran; si no, el enlace |

**Nivel de soporte en la v1 ([Q23](discovery/questions-log.md#q23)):**

| Nivel | Clientes | Cómo se garantiza |
|---|---|---|
| Garantizado | Claude Code y VS Code/Copilot, por `stdio` y por HTTP remoto (gateway) | Pruebas e2e |
| Por contrato | Cualquier cliente que cumpla el estándar MCP | Suite de conformidad en CI con un cliente genérico del SDK oficial, en dos perfiles: con *elicitation* y sin ella |
| Mejor esfuerzo | Claude Desktop, Codex, OpenCode y el resto | Sin e2e propios; los cubre la suite de conformidad |

`capabilities` informa el canal que se usará para el consentimiento (`elicitation` o `relay`).

- Los roles devuelven **bytes crudos**: el motor es dueño del prompt, el esquema, el presupuesto (200 KiB de contexto por rol, techo de 4 MiB de diff) y la admisión.
- `capabilities` declara el proveedor (`base_url` sin secretos), el modelo por rol y el estado de la conexión. Si no hay credencial utilizable, el servidor responde el `stop` tipado antes de crear autoridad, nunca un PASS.
- El refutador no tiene *probe* ejecutable (en la referencia solo existía con Codex): siempre se agrega `probe unavailable on <runtime>` y refuta solo leyendo los árboles congelados. Los revisores son llamadas sin estado sin entorno donde ejecutar, y ejecutar código del usuario en el gateway sería un riesgo sin *sandbox* dedicado ([Q34](discovery/questions-log.md#q34)).
- Timeouts: 25 s para operaciones negociadas, 120 s para START y armado de contexto, 600 s para la captura de un rol.

### 12.3 Acceso al workspace sin depender del cliente

Igual que un índice de código como CodeGraph o *code-review-graph*, el servidor necesita el workspace actual, pero **no lo pide al cliente con *roots*** (deprecado). Orden de resolución:

1. Configuración del servidor: `--workspace <dir>` en `stdio` (por ejemplo `${CLAUDE_PROJECT_DIR}` o `${workspaceFolder}`), o el espejo efímero de la sesión en el gateway ([§11](#11-acceso-remoto-al-workspace)).
2. Directorio de trabajo del proceso, solo en `stdio` (por ejemplo, el `workingDirectory` de la entrada stdio en el SDK de Copilot).

Las herramientas **no** aceptan un `cwd` del cliente ([§8.1](#81-herramientas)): el workspace queda fijo al arrancar, así un agente no puede apuntar RDD a otro repositorio por error ni, en el gateway, salirse del workspace de la sesión. El repositorio cruzado usa un selector explícito y queda para la v1.1 ([Q18](discovery/questions-log.md#q18)).

El resultado se normaliza a la raíz del worktree y su `git common dir`. Una ruta fuera del alcance configurado se rechaza con un código tipado.

**Sesión del gateway sin conector activo ([Q31](discovery/questions-log.md#q31)):** el modo remoto normal usa el conector del equipo del usuario ([§11](#11-acceso-remoto-al-workspace)). Si un cliente entra al gateway por HTTP y en esa sesión no hay conector (un cliente web o un agente en la nube sin conector), no hay espejo ni canal de *write-back*: `capabilities` informa `workspace_unavailable` y los verbos que mutan devuelven un `stop` tipado sin mutar. Nunca se sube el repositorio por otra vía. Un agente en la nube con el repositorio clonado en su propio *sandbox* usa el modo local (`stdio`).

### 12.4 Herramientas relacionadas

| Herramienta | Qué hace | Relación con RDD |
|---|---|---|
| *code-review-graph* | Indexa el repositorio con Tree-sitter en SQLite y expone por MCP (`stdio` o HTTP) el radio de impacto de un cambio: llamadores, dependientes y pruebas afectadas. No llama a ningún LLM ni lanza revisores; el agente anfitrión escribe la revisión con ese contexto | **Complementaria, no sustituta.** Da contexto estructural, pero no tiene aislamiento, consentimiento, admisión, corrección acotada ni recibos. Puede alimentar el contexto de las lentes ([Q41](discovery/questions-log.md#q41)) |
| Revisor *pre-commit* del ecosistema de origen | Script que instala un *hook* `pre-commit`, envía los archivos en *staging* y un archivo de reglas (`AGENTS.md`) al CLI de un proveedor (Claude, Gemini, Codex u Ollama) y bloquea el commit si la respuesta no empieza con `STATUS: PASSED` | **Complementaria.** Es una puerta rápida, barata y bloqueante sobre reglas del proyecto en cada commit. RDD es un ciclo de revisión de riesgo, no bloqueante, para candidatos terminados y de riesgo alto. Confirma el patrón de este PRD: el aislamiento real lo da una invocación nueva del modelo, no el host |

**Cuándo usar cada uno:** el índice de impacto durante la implementación y como contexto de revisión; la puerta *pre-commit* en cada commit para reglas de estilo y convenciones; RDD solo cuando `assess` devuelve `review_due` (riesgo alto) o el usuario lo pide.

## 13. Requisitos funcionales

Prioridad: **P0** = MVP · **P1** = paridad completa · **P2** = posterior.

### RF-M · Modo

RDD se puede activar o desactivar a nivel global y por workspace, con las variables por nivel que define el gateway (D17, `global-off-wins`). La anulación por clon viene del motor de referencia y se conserva como tercer nivel.

| Nivel | Quién lo controla | En local | En el gateway | Se comparte |
|---|---|---|---|---|
| Global | El usuario | `RDD_ENABLED` o `~/.<ns>/state.json` | Valor del usuario en el dashboard | No |
| Workspace | El repositorio | `capabilities.rdd.enabled` en `<worktree>/.platform-agentic/settings.json` | El mismo archivo: lo lee el conector y lo valida el gateway | Sí, por git |
| Clon | El usuario, en ese clon | `<git-common-dir>/<ns>/review-mode/` | Las mismas rutas, por el canal de *write-back* | No |

```json
{ "capabilities": { "rdd": { "enabled": false } } }
```

| Global | Workspace | Clon | Efectivo | Fuente que decide |
|---|---|---|---|---|
| sin valor | sin valor | sin valor | ON | `default` |
| ON | sin valor u ON | sin valor | ON | `global` si el workspace no tiene valor; si no, `workspace` |
| OFF | cualquiera | cualquiera | **OFF** | `global` |
| sin valor u ON | cualquiera | OFF | **OFF** | `clone` |
| sin valor u ON | OFF | sin valor | **OFF** | `workspace` |
| sin valor | ON | sin valor | ON | `workspace` |

- **RF-M1 (P0)** `mode status|enable|disable` con `--scope global|clone` y `--expected-revision`. Devuelve `rdd.rdd-mode-status/v1` con el valor de cada nivel, la fuente que decide y el modo efectivo.
- **RF-M2 (P0)** Resolución según las tablas: activo por defecto y cualquier OFF gana. Un nivel sin valor no decide. Un valor inválido o una lectura fallida cuenta como OFF, salvo que el global ya esté en OFF: en ese caso no se leen los demás niveles. `RDD_ENABLED` acepta `on`, `true` o `1` y `off`, `false` o `0`, sin distinguir mayúsculas; vacía o ausente es "sin valor" (se lee `~/.<ns>/state.json`) y cualquier otro valor es inválido. Mientras `RDD_ENABLED` tenga un valor, `mode enable|disable --scope global` no escribe nada y se rechaza con `global_mode_set_by_environment`.
- **RF-M4 (P0)** El nivel workspace es de solo lectura para el MCP: `mode` nunca escribe el archivo versionado. La carpeta (`.platform-agentic` por defecto) es configurable; en el gateway la define el dashboard ([Q40](discovery/questions-log.md#q40)).
- **RF-M5 (P0)** En el gateway, `mode enable|disable --scope global` se rechaza con un motivo tipado que remite al dashboard; `--scope clone` sigue disponible. El global es del usuario; el control de la organización se hace con la ACL. El gateway entrega el valor de cada nivel por separado (`global`, `workspace`) y RDD aplica `global-off-wins` y reporta la fuente que decide ([Q16](discovery/questions-log.md#q16)).
- **RF-M6 (P0)** El modo se vuelve a comprobar en cada verbo que muta. Apagar RDD con una revisión en curso no borra la autoridad: se puede retomar al activarlo. Cuándo aplica cada nivel ([Q38](discovery/questions-log.md#q38)): el workspace se relee antes de cada verbo que muta (en el gateway, del espejo fresco) y aplica de inmediato; el clon aplica de inmediato en ambos modos; el global aplica de inmediato en local y en la siguiente sesión en el gateway. RDD solo lee `capabilities.rdd.enabled` y cualquier valor no booleano cuenta como OFF.
- **RF-M7 (P0)** El archivo se lee del worktree vivo del repositorio **objetivo**, nunca del candidato congelado. En una revisión de repositorio cruzado manda el archivo de B, no el de la sesión A ([Q12](discovery/questions-log.md#q12)).
- **RF-M8 (P0)** Habilitar RDD en cualquier nivel no equivale a consentir un candidato (I13), y la ACL del gateway siempre gana.
- **RF-M3 (P0)** Ubicación del interruptor: los verbos que mutan se niegan con `rdd_disabled`; `status`, `schema`, `inspect-*`, `validate` y `--preflight` siguen disponibles, y `abandon` está sancionado aparte.

### RF-A · Evaluación (`assess`)

- **RF-A1 (P0)** Clasificación por evidencia: `service_token`, `shell_source`, `executable_mode`, rutas calientes (`auth`, `security`/`webhook`, `payments`), `process_boundary` con tope de escaneo de 8 MiB, el catálogo `dangerous_sink` por extensión de archivo (CWE-295/502/94/78/327/942/732/347/352/611), `configuration_change` y prueba de contenido pasivo (extensiones, modo regular y *magic bytes*). El catálogo son datos versionados del paquete con una prueba por entrada; la configuración del usuario o del workspace solo puede agregar rutas y *sinks*, nunca quitar ni debilitar los incorporados ([Q36](discovery/questions-log.md#q36)).
- **RF-A5 (P1)** Ampliar el catálogo incorporado a Scala (`.scala`), los *sinks* propios de Angular, React, Vue y Svelte (incluidas sus plantillas `.html`, `.vue`, `.svelte`) y Spring Security, cada entrada con su CWE y casos positivos y negativos ([Q36](discovery/questions-log.md#q36)).
- **RF-A2 (P0)** `review_due` en este orden: `already_reviewed`, luego `high_risk` (verdadero), luego `under_budget` (medium) y por último `passive`. Si es verdadero, devuelve `next_transition` hacia el STATUS de preflight.
- **RF-A3 (P0)** `--escalate-item` (número 1–6 o su ID: `irreversible_data`, `security`, `consumed_contract`, `concurrency`, `delivery_environment`, `untested_regression`) con un `--escalate-reason` de una línea y como máximo 500 bytes. Solo sube el nivel y queda congelado en la autoridad con número e ID. La lista se publica como enumeración en `rdd://schemas/` y en el contrato; agregar un ítem es una versión nueva del esquema y los números nunca cambian de significado ([Q35](discovery/questions-log.md#q35)).
- **RF-A4 (P0)** `--base-ref` + `--committed-only` sobre el límite revisado, con avance del límite tras el reconocimiento.
  - Decisión: el límite solo emite las paradas `acknowledged_predecessor_passive_delta` y `acknowledged_boundary_reaches_head`; el rango explícito de `--base-ref` no se avanza, la ventana es de 64 commits en primer padre y cualquier fallo de git o de hechos deja la oferta intacta (fail open).

### RF-S · STATUS y START

- **RF-S1 (P0)** El STATUS sin selector hace solo el preflight del candidato del worktree actual y devuelve exactamente una invocación START. Nunca descubre autoridad ambiental.
- **RF-S2 (P0)** El START crea una transacción ligada a linaje, worktree y objetivo, con el candidato congelado ([I1](#6-invariantes-no-negociables)). Un replay exacto de un START activo devuelve `replayed`. Solo hay una transacción activa por (worktree, objetivo), garantizada con un bloqueo exclusivo durante START: un START no idéntico sobre ese par devuelve un `stop` tipado (nombre provisional `transaction_already_bound`) con el linaje existente, y nunca crea un linaje paralelo. Varias sesiones pueden trabajar sobre el mismo repositorio ([Q37](discovery/questions-log.md#q37)).
- **RF-S3 (P0)** Selección de lentes: `passive` da 0 (aprueba de inmediato), `medium` da 1 (`--focus`, por defecto `reliability`), `high` da 4 en orden canónico, y `--lenses`/`--lenses-reason` las reemplazan en `medium` y `high`.
- **RF-S4 (P0)** STATUS ligado con `lineage`, `revision` y `target`: devuelve `execute`, `collect` o `stop`, más `forecast` opcional.
- **RF-S5 (P1)** Proyección `staged`, `--workspace-overlay`, `--untracked-scope exclude|select`, `--intended-untracked` y el inventario esperado.
  - El worktree que se lee en vivo (cambios actuales y overlay) responde por sus archivos no rastreados. Un inventario no vacío y sin declarar se rechaza con `untracked_inventory_undeclared` en START y en `assess`; el STATUS lo responde con `collect` `intended_untracked_selection_required`, sin `target`, linaje ni revisión, con un solo input `untracked_selection` que lleva `eligible_paths` y `expected_untracked_inventory` (`sha256` bajo `rdd.intended-untracked-inventory/v1`) y el comando que repite el STATUS con la respuesta.
  - La declaración es `--untracked-scope=exclude|select`, `--expected-untracked-inventory=<digest>` y un `--intended-untracked=<ruta>` por archivo, o una sola `--intended-untracked-selection` con un JSON `rdd.review-intended-untracked-selection/v1`; no se mezclan. `exclude` no lleva rutas, `select` lleva al menos una y todas deben estar en el inventario. Un digest viejo da `stale_untracked_inventory` y una ruta fuera del inventario da `intended_untracked_ineligible`; un directorio con otro repositorio o una ruta no canónica da `untracked_scope_undiscoverable`.
  - `staged` rechaza cualquier declaración (nunca lee el worktree), `select` no aplica a un rango confirmado, y los rangos confirmados nunca descubren: repetir `exclude` en un linaje `--committed-only` no comprueba el digest. La identidad ignora la lista elegida; solo cambia el árbol candidato congelado, que incluye los archivos elegidos como lo haría `git add`.
  - El descubrimiento no usa el binario de git: lee `.gitignore`, `info/exclude` y el `core.excludesFile` global.

### RF-C · Consentimiento

- **RF-C1 (P0)** El sobre `rdd.review-integration.consent/v3` tiene dos opciones en orden fijo, `granted` y `declined`, cada una con su invocación START completa (`--target`, `--target-evidence`, `--consent`), y `off_path` hacia `mode disable`.
- **RF-C2 (P0)** `relay` no persiste nada; `declined` devuelve un resultado tipado sin registro; `passive` nunca pregunta. Locales `en` y `es` como catálogos de datos; `start --locale` (por defecto `en`); un idioma sin catálogo usa `en` y marca `locale_fallback: true` ([Q26](discovery/questions-log.md#q26)).
- **RF-C3 (P1)** El *latch* `asked.json`. En MCP no hay TTY, así que no hay *latch*.
- **RF-C4 (P0)** Canal del consentimiento ([Q14](discovery/questions-log.md#q14)): si el cliente declara *elicitation*, el sobre se presenta por formulario de *elicitation* (el humano responde directo, sin pasar por el agente); si no, se releva al agente como *Lossless Blocking Prompt*. La autoridad registra `consent_channel: elicitation | relay`. Prueba de aceptación: un ciclo con cada canal y el campo correcto en la autoridad.

### RF-R · Captura, admisión, refutación, corrección y validación

- **RF-R1 (P0)** `capture-result` por slot de lente, con `--expected-revision`, `--lens`, `--order` y `--subject-hash`. El motor materializa el contexto inmutable, ejecuta el backend y admite ([I6](#6-invariantes-no-negociables)).
- **RF-R2 (P0)** Admisión con decisiones `completed|incomplete|ambiguous|out_of_scope|binding_mismatch`, el respaldo contra `inspection.status=completed` con fallo de acceso reportado en la prosa, y la degradación causal.
- **RF-R3 (P0)** Causalidad y resultados: un hallazgo no severo es `info`; uno severo con evidencia insuficiente o causalidad desconocida es `inconclusive` y escala; uno severo preexistente o solo de la base es un *follow-up*; uno severo determinista sin refutador queda corroborado.
- **RF-R4 (P0)** `capture-refuter`: un lote único con `corroborated|refuted|inconclusive`.
- **RF-R5 (P0)** `capture-correction-plan` (`rdd.review-correction-plan/v1`) y la corrección acotada: una sola, con presupuesto, sobre un `fix-diff` cuya base es el candidato actual.
- **RF-R6 (P0)** `capture-validation` con el validador dirigido (`original_criteria`, `correction_regression` y `follow_ups`), con hasta 3 intentos `inconclusive`.
- **RF-R7 (P0)** `capture-unachievable` con `--reason`/`--detail` o `--withdraw` (que son excluyentes).
- **RF-R8 (P0)** Grupo concurrente: varios slots de una misma colección se pueden capturar en paralelo; la admisión no depende del orden de llegada.
- **RF-R9 (P0)** `inspect-candidate` (`name-status|numstat|stat|patch|object`) y `lens-context`, siempre sobre los árboles inmutables.
- **RF-R10 (P2)** Puerto opcional `ImpactContextPort`: agrega un resumen de impacto (llamadores, dependientes y pruebas afectadas) al contexto de cada lente, dentro del mismo presupuesto de 200 KiB y calculado sobre el árbol congelado, nunca sobre el worktree vivo. Sin indexador, la revisión funciona igual que en la v1 ([Q41](discovery/questions-log.md#q41)).

### RF-K · Aprobación y quema

- **RF-K1 (P0)** Token aleatorio de 256 bits publicado de forma atómica con `approved`; el STATUS lo reofrece hasta el reconocimiento.
- **RF-K2 (P0)** `acknowledge-approved` con `--lineage --target --expected-revision --token` (todos obligatorios). Devuelve `rdd.review-acknowledged/v1` y borra la autoridad. Un token incorrecto, obsoleto o repetido se rechaza sin crear nada.
- **RF-K3 (P0)** Paradas terminales `target_already_acknowledged`, `acknowledged_predecessor_passive_delta` y `acknowledged_boundary_reaches_head`.

### RF-X · Mantenimiento y recuperación

- **RF-X1 (P0)** `invalidate`, solo sobre un `reviewing` prístino.
- **RF-X2 (P0)** `abandon` con `operator_disposition|retired_schema` y un *binding* de autorización de mantenedor (plantilla de 8 líneas).
- **RF-X3 (P1)** `recover` (linaje sucesor + autorización), `repair`, `reopen-results`, `reclaim` e `inspect-authority`.
- **RF-X4 (P2)** `store-reset` con `--confirm`.
- **RF-X5 (P2)** Verbo de limpieza explícito para autoridades escaladas olvidadas, solo si ocupan espacio en la práctica; nunca automático ([Q32](discovery/questions-log.md#q32)).

### RF-G · Puertas

- **RF-G1 (P0)** `validate --gate post-apply|pre-commit|pre-push|pre-pr|release` devuelve `invalidated/unmanaged` o `disabled/unmanaged`, con `allowed:false`, y nunca bloquea.

### RF-H · Activos del harness por MCP

- **RF-H1 (P0)** Publicar el contrato del orquestador, la puerta de verificación y los esquemas como recursos MCP, versionados con digest.
- **RF-H2** Eliminado: con un solo backend (`llm-api`) el contrato no varía por runtime ([Q29](discovery/questions-log.md#q29)).
- **RF-H3 (P0)** El recordatorio de revisar va en el texto que el agente lee: el campo `instructions` del servidor y la regla de entrada del contrato piden llamar `assess` antes de dar por terminado un cambio que muta código. El MCP no instala hooks ni emite notificaciones para esto; la documentación trae recetas opcionales por host ([Q17](discovery/questions-log.md#q17)).

### RF-T · Transporte y despliegue

- **RF-T1 (P0)** Entrada `stdio` con `--workspace <dir>` para el plugin.
- **RF-T2 (P0)** Entrada Streamable HTTP, sin estado entre sesiones; el gateway la levanta `per-session`.
- **RF-T3 (P0)** Paquete npm con versión fija e integridad verificable (D16). Distribución ([Q28](discovery/questions-log.md#q28)): `@jagoqui/rdd` en GitHub Packages, no en npmjs.com. Desde 2026-12-25 el repositorio (`jagoqui/rdd`) es público para evitar el bloqueo de CI por facturación; GitHub Packages sigue exigiendo un token `read:packages` para instalar, y si el repositorio vuelve a ser privado no cambia nada en la distribución; al migrar a Azure Repos corporativo (`git push --mirror`, con historial) pasa a un feed de Azure Artifacts con el scope corporativo. Solo cambian el scope y la URL del registro en `.npmrc`.
- **RF-T4 (P0)** El ciclo completo funciona con un cliente MCP que solo implemente herramientas: sin *sampling*, *roots* ni *elicitation*. Prueba de aceptación: un ciclo `high` de punta a punta con un cliente MCP mínimo de prueba.
- **RF-T5 (P0)** Cada rol se ejecuta en una petición LLM sin estado que cumple los requisitos de aislamiento de [§12.2](#122-backend-del-revisor-y-conexión-del-proveedor); una prueba captura la petición y verifica que no lleva herramientas, historial ni texto del host.
- **RF-T6 (P0)** Sin credencial, el servidor ofrece la conexión del proveedor por *elicitation* en modo URL cuando el cliente la declara, y siempre devuelve el mismo enlace en el `stop` tipado `reviewer_backend_unavailable`. Nunca pide secretos por formulario ni por argumentos de herramientas. Prueba de aceptación: el ciclo de conexión funciona en un cliente con modo URL y en uno sin *elicitation* (por ejemplo el SDK de Copilot).
- **RF-T7 (P0)** Windows es obligatorio en modo local, junto con Linux y macOS: rutas, finales de línea y bloqueos con `LockFileEx` ([Q24](discovery/questions-log.md#q24)).
- **RF-T8 (P0)** Una sesión del gateway sin conector activo responde `workspace_unavailable` en `capabilities` y un `stop` tipado en los verbos que mutan, sin mutar ([Q31](discovery/questions-log.md#q31)).

### RF-O · Observabilidad

- **RF-O1 (P0)** Métricas y eventos **sin contenido**: verbo, código de razón, duración, backend del revisor, bytes de contexto, resultado de admisión, y modelo y tokens de entrada y salida por rol. Nunca diffs, prompts ni hallazgos en texto ([Q27](discovery/questions-log.md#q27)).
- **RF-O2 (P0)** Se emiten en formato OpenTelemetry (OTLP) para que el gateway o cualquier colector los reciba sin adaptador propio. Sin colector configurado no se emite nada.

## 14. Seguridad y modelo de amenazas

Heredado del motor de referencia:

- **Dentro del alcance:** corrupción, escrituras interrumpidas, escritores concurrentes u obsoletos, la carrera entre STATUS y publicación, y la deriva del repositorio.
- **Controles:** validación estricta, transiciones legales sobre estado bloqueado, reemplazo atómico, bloqueo con revisión esperada, reconocimiento de reintentos exactos y re-derivación desde git en vivo.
- **Fuera del alcance:** un actor malicioso con el mismo usuario. Los checksums no son autenticación.

Lo que agrega el modo remoto:

| Amenaza | Control |
|---|---|
| El gateway pide rutas fuera del workspace | El conector valida el alcance declarado y rechaza symlinks hacia afuera |
| Una sesión lee el workspace de otra | `per-session` (D5); el canal está ligado a la sesión y a la credencial del conector |
| Contenido del candidato en registros del servidor | Prohibido registrar bytes del candidato y prompts; solo se registran IDs, digests y códigos |
| Inyección de prompt desde el código revisado | El revisor no tiene herramientas; la admisión valida el esquema y la cobertura; la causalidad se prueba sobre líneas cambiadas |
| Un bloqueo huérfano por una caída del conector o del túnel | Lease con TTL y renovación; al expirar, el estado se re-deriva bajo un bloqueo nuevo |
| El repositorio apaga RDD con su `settings.json` sin que el usuario lo note | El repositorio solo puede apagar, nunca activar contra un OFF del usuario; `mode status` y `rdd_disabled` informan que decidió `workspace` |
| Envío del código a un proveedor LLM | Credencial y proveedor que elige el usuario, allowlist global opcional y exclusión de repositorios sensibles apagando RDD en el workspace o el clon (`global-off-wins`); `capabilities` declara el proveedor y el modelo ([Q10](discovery/questions-log.md#q10)) |
| Falsificación de la autorización de mantenedor | El *binding* se liga al linaje, la revisión y el actor; se acepta solo desde la herramienta, nunca desde texto del revisor |

## 15. Neutralización de marca y licencia

- **Regla:** ningún identificador, texto, ruta, variable, esquema, prompt ni documento puede nombrar al proyecto de origen, a sus autores, a su persona ni a sus productos asociados. **Única excepción:** el archivo `THIRD_PARTY_NOTICES` (ver Licencia).
- **Verificación automática (decidido en [Q20](discovery/questions-log.md#q20)):** una prueba de CI compara hashes SHA-256 de tokens normalizados y n-gramas de hasta 3 tokens contra `ci/banned-terms.sha256`, sobre el árbol del repositorio con sus rutas, los mensajes de commit de la rama y el tarball de `npm pack`, y falla si encuentra alguno. El reporte muestra ruta, línea e índice del hash, nunca el término. Los términos se agregan con `pnpm banned:add` (stdin).
- **Licencia (decidido en [Q21](discovery/questions-log.md#q21)):** se porta la lógica, los prompts y los esquemas (traducir Go a TS es obra derivada). Como la licencia MIT exige conservar el aviso en las "copias o porciones sustanciales", el paquete y el repositorio incluyen `THIRD_PARTY_NOTICES` con el aviso de copyright y el texto de la licencia del origen. Su política de marcas permite referencias verdaderas, pero exige que el derivado use otro nombre y que no parezca oficial; por eso el producto se llama `rdd` y el origen solo aparece en ese archivo. La lista de términos prohibidos de CI excluye `THIRD_PARTY_NOTICES`. **Pendiente:** validación del área legal si el producto se distribuye fuera de la organización.

## 16. Fases

| Fase | Alcance | Criterio de salida |
|---|---|---|
| F0 · Spike | Git en JS: congelar un candidato con índice temporal y calcular la identidad, local y sobre un FS remoto simulado con latencia | Árbol idéntico al de `git write-tree` en 5 repositorios de prueba; medición de latencia |
| F1 · Núcleo P0 local | Base de ingeniería ([§7.1](#71-estándares-de-ingeniería)) y migración del código de F0 a ella; luego modo, `assess`, STATUS/START, consentimiento, captura con `llm-api` (con un proveedor compatible con OpenAI y otro de Anthropic), revisión de rangos de commits (`--base-ref`/`--committed-only`, RF-A4) y límites de commits, admisión, refutador, corrección, validador, quema, `validate`, `invalidate`, `abandon`, contrato único como recurso y prompt, `instructions` del servidor y recetas de hooks por host, por `stdio` | Pruebas de contrato contra los fixtures y escenarios E1 de punta a punta |
| F2 · Remoto | Lectura del espejo efímero, canal de *write-back* (escritura atómica y leases) y entrada Streamable HTTP | E2 de punta a punta contra el espejo del gateway (spike G8) |
| F3 · Paridad P1 (v1.1) | `staged`, overlay, no rastreados, `recover`/`repair`/`reopen`, repositorio cruzado y `forecast` | Matriz de paridad completa |
| F4 · Vista (después de la v1) | MCP App de estado opcional: lee lo mismo que `status`, sin datos ni acciones propios ([Q33](discovery/questions-log.md#q33)) | La vista muestra el mismo estado que `status` en un cliente con soporte de MCP Apps |

**La v1 es F0 + F1 + F2** ([Q16](discovery/questions-log.md#q16)): el P0 completo más la revisión de rangos de commits, solo con el contrato v2, en local y en el gateway.

**Fuera de la v1:**

| Cuándo | Qué | Origen |
|---|---|---|
| v1.1 | Proyección `staged`, `--workspace-overlay`, archivos no rastreados (`--untracked-scope`, `--intended-untracked`) | RF-S5, [Q16](discovery/questions-log.md#q16) |
| v1.1 | `recover`, `repair`, `reopen-results`, `reclaim` e `inspect-authority` | RF-X3 |
| v1.1 | Repositorio cruzado (E3), elegido por nombre de una lista que publica el servidor | [Q12](discovery/questions-log.md#q12), [Q18](discovery/questions-log.md#q18) |
| v1.1 | `forecast` en STATUS | RF-S4, [Q16](discovery/questions-log.md#q16) |
| v1.1 | Registro de versiones del contrato: `SUPPORTED_CONTRACTS`, contrato mínimo por operación y `supported_contracts` en `capabilities` (campo opcional de este servidor); sin soporte legado | decisión de producto del 2026-12-22 |
| v1.1 | LFS nativo: el puntero se calcula sin ejecutar `git-lfs` | [Q08](discovery/questions-log.md#q08) |
| v1.1 | Catálogo de *sinks* ampliado: Scala, Angular, React, Vue, Svelte y Spring | RF-A5, [Q36](discovery/questions-log.md#q36) |
| v1.1 | *Latch* de consentimiento `asked.json` | RF-C3 |
| Posterior (P2) | `store-reset` con `--confirm` | RF-X4 |
| Posterior (P2) | Contexto de impacto para las lentes (`ImpactContextPort`) | RF-R10, [Q41](discovery/questions-log.md#q41) |
| A evaluar | Verbo de limpieza de autoridades escaladas, si ocupan espacio | RF-X5, [Q32](discovery/questions-log.md#q32) |
| A evaluar | *Probe* ejecutable del refutador en *sandbox*, solo en modo local, si los falsos positivos duelen | [Q34](discovery/questions-log.md#q34) |
| Después de la v1 | MCP App de estado (F4) | [Q33](discovery/questions-log.md#q33) |
| Nunca | Contrato `review-integration/v1` congelado, *sampling*, adaptadores por CLI de host, instalador, `sync`, TUI, interoperar con el estado del binario de referencia y RDD desde CI | [§3](#no-objetivos-v1), [Q09](discovery/questions-log.md#q09), [Q16](discovery/questions-log.md#q16), [Q31](discovery/questions-log.md#q31) |

## 17. Estrategia de pruebas

- **Pirámide:** muchas unitarias aisladas en `__test__/` (100 % de cobertura en `domain`, `application` e `infrastructure`); menos de integración contra git y FS reales en directorios temporales; pocas e2e con un cliente MCP real. Se complementan con pruebas de propiedades en los parsers y de mutación en `domain` ([§7.1](#71-estándares-de-ingeniería)).
- **Contrato:** cada salida se valida contra los JSON Schemas neutralizados de `.agents/reference/contracts/v2/`, y se compara con los fixtures.
- **Paridad de comportamiento:** se portan los escenarios de las pruebas del motor de referencia (transiciones, conflictos de revisión, quema, causalidad y presupuestos) como pruebas de caja negra sobre la herramienta `review`.
- **Clientes ([Q23](discovery/questions-log.md#q23)):** e2e con Claude Code y VS Code/Copilot por `stdio` y por HTTP remoto; suite de conformidad en CI con un cliente genérico del SDK oficial, en dos perfiles (con *elicitation* y sin ella).
- **Oráculo diferencial, no requerido (decidido en [Q22](discovery/questions-log.md#q22)):** un job manual y nocturno ejecuta la misma secuencia de verbos en este MCP y en el binario de referencia, con capturas de revisores fijas, y compara estados, transiciones, reason codes, `next_transition` y forma del JSON tras normalizar hashes, IDs y nombres. El binario se obtiene con `oracle:fetch` desde una URL y un SHA-256 secretos y nunca se distribuye. Cada diferencia se clasifica como bug o como divergencia aceptada; las divergencias intencionales son las del [Anexo C](#anexo-c-brechas-entre-documentación-y-código-de-referencia), y el comparador las lee para no reportarlas como fallo ([Q19](discovery/questions-log.md#q19)). Si la política de la organización no permite ejecutarlo en CI, corre solo en local.
- **Determinismo:** reloj, aleatoriedad y backend de revisor inyectables; un backend falso con respuestas grabadas.
- **Gateway:** espejo desfasado, canal de *write-back* simulado con latencia, cortes, escrituras parciales y leases que expiran.
- **Sistemas operativos:** Linux, macOS y Windows (rutas, bloqueos y finales de línea).

## 18. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Diferencias entre git en JS y git nativo (índice v4, *split index*, `sparse checkout`, `core.autocrlf`, filtros LFS y `clean/smudge`) | Identidades distintas o candidatos incompletos | Spike F0 con índices v2–v4, CRLF y worktree enlazado; lector de índice propio (v2–v4, extensiones opcionales ignoradas); rechazo tipado `repository_feature_unsupported` solo sobre las rutas que cambian (*skip-worktree*, extensiones obligatorias, `filter=`, `ident`, `working-tree-encoding`); nunca ejecutar programas externos; LFS nativo en la v1.1 ([Q08](discovery/questions-log.md#q08)) |
| Espejo desfasado o primera sincronización lenta en repositorios grandes (`.git` pesa la mayor parte) | Congelar un candidato distinto del real o superar los timeouts de 25 s y 120 s | START exige un espejo al día; subida en trozos que el gateway aún tiene abierta; presupuestos medidos ([Q11](discovery/questions-log.md#q11)) |
| Alcance enorme (paridad P1) | Retraso | Fases; P0 primero con la matriz de paridad visible |
| *Sampling* y *roots* deprecados en la spec `2026-07-28`, sin reemplazo estándar | Revisores ligados a pocos hosts | Solo `llm-api`, workspace por argumento o configuración ([§12](#12-ejecución-de-revisores), [Q09](discovery/questions-log.md#q09)) |
| La *elicitation* en modo URL puede cambiar en revisiones futuras de la spec | El flujo de conexión deja de funcionar en algunos clientes | El enlace en el `stop` tipado funciona siempre con solo herramientas (RF-T6) |
| La revisión consume una credencial propia y no la suscripción del host | Costo y gestión de credenciales | Credencial del usuario (D3/D8), visible en `capabilities`; modelo por rol configurable ([Q10](discovery/questions-log.md#q10), [Q25](discovery/questions-log.md#q25)) |
| Fuga de código hacia un proveedor LLM | Cumplimiento | Allowlist global opcional y apagado de RDD en repositorios sensibles ([Q10](discovery/questions-log.md#q10)) |
| Brecha documentación/código en la referencia | Replicar lo incorrecto | Por defecto manda el código; si viola una garantía de seguridad o un invariante del PRD, no se replica y se marca como divergencia intencional. Cada brecha va al [Anexo C](#anexo-c-brechas-entre-documentación-y-código-de-referencia) ([Q19](discovery/questions-log.md#q19)) |

## 19. Métricas de éxito

- 100 % de las salidas P0 válidas contra sus esquemas y el 100 % de los fixtures igualados.
- Cero términos prohibidos en el repositorio y en el paquete publicado.
- Latencia p95, sin contar el tiempo del LLM y en el gateway con el espejo ya sincronizado ([Q11](discovery/questions-log.md#q11)):

  | Operación | Local | Gateway |
  |---|---|---|
  | `assess` | < 1 s | < 1,5 s |
  | START | < 10 s | < 20 s |
  | STATUS | < 500 ms | < 1 s |

  Repositorio de referencia: la copia del origen en `assets/<origen>/` (2 901 archivos versionados, 64 MB, `.git` de 99 MB) con un cambio sintético de 30 archivos; la copia de los spikes G6/G8 del gateway se usa como segunda referencia.
- El harness de SinergIA ejecuta un ciclo `high` completo (4 lentes, corrección, validación y quema) solo con el MCP.

## Anexo A. Mapa de verbos

| Verbo | Fase | Muta | Notas |
|---|---|---|---|
| `mode status\|enable\|disable` | P0 | sí (enable/disable) | Accesible incluso con RDD apagado |
| `capabilities` | P0 | no | Lista las funciones, como `start_lens_selection`, y los backends de revisor |
| `assess` | P0 | no | `rdd.review-assessment/v1` |
| `status` | P0 | no | Preflight sin selector o ligado |
| `start` | P0 | sí | `--consent relay\|granted\|declined` |
| `capture-result` | P0 | sí | Lente |
| `capture-refuter` | P0 | sí | Lote único |
| `capture-correction-plan` | P0 | sí | `--correction-lines` |
| `capture-validation` | P0 | sí | Validador dirigido |
| `capture-unachievable` | P0 | sí | `--withdraw` |
| `acknowledge-approved` | P0 | sí (quema) | Token exacto |
| `inspect-candidate`, `lens-context`, `schema` | P0 | no | Árboles inmutables |
| `validate` | P0 | no | Informativo |
| `invalidate`, `abandon` | P0 | sí | Mantenedor |
| `recover`, `repair`, `reopen-results`, `reclaim`, `inspect-authority` | P1 | sí/no | Mantenedor |
| `store-reset` | P2 | sí | Destructivo, con `--confirm` |
| `stop-hook`, `opencode-transport`, `sync` | — | — | Fuera de alcance o reemplazados ([RF-H](#rf-h--activos-del-harness-por-mcp)) |

## Anexo B. Códigos de razón

**`execute`:** `fresh_target_ready`, `approved_acknowledgement_required`, `review_status_required`, `correction_status_required`, `recovery_authorized`, `repair_authorized`, `disposition_authorized`.

**`collect`:** `reviewer_results_required`, `provider_refuter_required`, `targeted_validation_required`, `targeted_validation_inconclusive_recapture_required`, `correction_plan_required`, `empty_candidate_base_ref_required`, `lineage_selection_required`, `intended_untracked_selection_required`, `recovery_authorization_required`, `recovery_target_unrepresentable`, `disposition_authorization_required`, `capture_operation_kind_probe`.

**`stop`:** `rdd_disabled`, `target_already_acknowledged`, `acknowledged_predecessor_passive_delta`, `acknowledged_boundary_reaches_head`, `staged_workspace_overlay_recovery_unavailable`, `empty_base_diff_bootstrap_required`, `corrupted_or_unverifiable_authority`, `missing_authority_binding`, `captured_artifacts_unverifiable`, `captured_result_selection_unavailable`, `lens_context_budget_exceeded`, `correction_context_budget_exceeded`, `correction_request_unavailable`, `corrected_candidate_unavailable`, `manual_intervention_required`, `native_stop_required`, `recovery_scope_unchanged`, `unachievable_lens_slot`, `mirror_stale` (nuevo, espejo desactualizado, [§11](#11-acceso-remoto-al-workspace)), `reviewer_backend_unavailable` (nuevo, [§12.2](#122-backend-del-revisor-y-conexión-del-proveedor)), `workspace_unavailable` (nuevo, sesión del gateway sin conector, [§12.3](#123-acceso-al-workspace-sin-depender-del-cliente)), `managed_assets_outdated` (solo si llega `--contract-digest` y no coincide; la continuación es volver a leer `rdd://contract/orchestrator`, [Q15](discovery/questions-log.md#q15)).

## Anexo C. Brechas entre documentación y código de referencia

Regla ([Q19](discovery/questions-log.md#q19)): por defecto manda el código, porque es el comportamiento observable y el que compara el oráculo de [Q22](discovery/questions-log.md#q22). Si el código viola una garantía de seguridad o un invariante del PRD, no se replica: se decide caso por caso y se marca como divergencia intencional. El comparador diferencial lee esta tabla.

| ID | Brecha | Lado elegido | Motivo |
|---|---|---|---|
| C1 | La documentación dice que tras la quema no sobrevive ninguna lápida; el código deja el hecho de deduplicación `terminal-consumption` | Código | Es el comportamiento observable y evita reconocer dos veces el mismo objetivo ([§10](#10-persistencia)) |
| C2 | `capabilities` de la referencia anuncia `review.repair` en `operations`; este servidor respondía `verb_unsupported` a `repair` (P1/P2) | Cerrada en F3 (T8) | Ahora atiende `repair` y lo anuncia en `operations` (esquema local v2.6: cinco operaciones). Porta solo la clase `rejected_targeted_validator_terminal`, la única que existe sin `recover`; las clases ligadas a aristas de recuperación quedan fuera: ver C9 |
| C3 | La referencia ofrece los verbos `inspect-candidate` y `lens-context` para que el agente lea el candidato y el contexto de cada lente | Diferido (divergencia intencional) | Los revisores corren en el servidor con el backend `llm-api`, así que ningún revisor del lado del anfitrión necesita esos verbos; se retoman si aparece uno |
| C4 | RF-M3 dice que los verbos que mutan se niegan con `rdd_disabled`; el código de referencia no condiciona `acknowledge-approved` al interruptor, y `abandon` funciona con RDD apagado (F2) | Código | Condicionarlo dejaría sin salida una autoridad ya aprobada mientras `abandon` sigue disponible; se mantiene la paridad con la referencia |
| C5 | `capabilities` de la referencia anuncia las proyecciones `staged` y `workspace`; este servidor solo atendía `workspace` (RF-S5 es P1) | Cerrada en F3 (T3) | Ahora atiende `staged` (`--projection staged`) y anuncia `projections: ["staged", "workspace"]`; la diferencia ya no figura en la tabla de diferencias admitidas |
| C6 | `capabilities` de la referencia anuncia 16 ids de esquema que este servidor no emite ni sirve (`status/v5`, `operation/v2`, `repair/v2`, `receipt/v1`, entre otros); el `status` de este servidor responde `rdd.review-status/v1` | Divergencia intencional | `schemas` solo lista los ids que el verbo `schema` sirve; el comparador de contrato lo comprueba y lee la diferencia de la tabla de diferencias admitidas |
| C7 | Los fixtures de la referencia (`start`, `status`) muestran `correction_budget: 1` para 1 y 2 líneas, es decir `ceil(líneas/2)` sin piso; este servidor aplica el piso de 2 del invariante I8 | Divergencia intencional | I8 fija el piso de 2 para que una corrección mínima siempre tenga margen; el comparador de contrato lo lee de la tabla de diferencias admitidas (`correction_budget +2`, `correction_budget -1`) |
| C8 | El esquema de fallo de la referencia solo admite una `continuation` de tipo `read_resource` y solo para `managed_assets_outdated`; el stop de START por `rdd_disabled` lleva un comando de continuación, pero el fallo de `invalidate` no puede llevarlo | Divergencia intencional | El fallo de este servidor añade, para `rdd_disabled`, una `continuation` `read_resource` hacia el contrato publicado (campo opcional ya admitido por el esquema), cuya fila `rdd_disabled` dice cómo reactivar RDD; el esquema no cambia |
| C9 | La referencia anuncia `review.recover` entre las operaciones y deriva el id del sucesor; este servidor atiende `recover` (F3, T9) sin anunciarlo como sexta operación de `capabilities` y exige que el mantenedor elija el id con `--successor-lineage` | Divergencia intencional | `recover` es mantenimiento (no depende del interruptor) y `--preflight` solo lee. La autorización es el texto de nueve líneas `rdd.review-recovery-authorization/v1` firmado por el mantenedor (comparación en tiempo constante, huella sha-256 guardada en `recovery`); una repetición exacta responde `replayed` mientras el objetivo no se mueva. `inspect-authority` informa las aristas (predecesor ausente, revisión cambiada, objetivo sin cambio, bifurcación, ciclo) y ofrece `review abandon` como salida de cada arista inválida. `--base-ref` con `--projection staged` se rechaza con `request_invalid [projection]` |

## Fuentes

- Motor de referencia (local): `assets/<origen>/internal/reviewtransaction/`, `internal/cli/review_*.go`, `internal/reviewerprovider/`, `internal/consentenvelope/`, `contracts/review-integration/v2/` y `docs/review-*.md`. Mapeado con CodeGraph y dos exploraciones con evidencia `path:line`.
- Activos del harness, neutralizados: `.agents/`.
- Wiki pública del repositorio de origen (DeepWiki), sección "Receipt-Driven Development and Review Lifecycle".
- MCP actual de SinergIA: `plugins/sinergia/scripts/rdd/{server,review,transport,commands}.mjs`.
- Gateway: `../mcp-gateway/docs/discovery/exploration.md` (D1–D17, §5, §17, §18).
- Spec MCP `2026-07-28`: [sampling](https://modelcontextprotocol.io/specification/2026-07-28/client/sampling), [roots](https://modelcontextprotocol.io/specification/2026-07-28/client/roots) y [funciones deprecadas](https://modelcontextprotocol.io/specification/2026-07-28/deprecated) (SEP-2577), el [SEP-2577](https://modelcontextprotocol.io/seps/2577) y [elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation) (modo URL para credenciales de terceros).
- SDK de Copilot: DeepWiki de `github/copilot-sdk` (`mcpServers`, `workingDirectory`, *elicitation* en modo formulario y *sampling* experimental), consultada el 2026-12-04.
- *code-review-graph*: [repositorio](https://github.com/tirth8205/code-review-graph) y su DeepWiki.
- Revisor *pre-commit* del ecosistema de origen y adaptadores de revisor del motor de referencia: DeepWiki pública (consultada el 2026-12-04).
