# Registro de preguntas — RDD MCP

> **Propósito:** dejar claras las decisiones antes de implementar, con trazabilidad de cada respuesta.
> **Fuente:** [`../PRD.md`](../PRD.md)
> **Cómo responder:** en el chat (se registra aquí con fecha) o directamente en el campo **Respuesta**. Si la propuesta te sirve, basta con responder "ok propuesta".
> **Ronda 1 (2026-11-29):** 37 preguntas abiertas.
> **Ronda 2 (2026-12-01):** el usuario confirma la activación global y por workspace según D17 del gateway; Q16 parcial y nuevas Q38–Q40.
> **Ronda 3 (2026-12-04):** el usuario pide que RDD no dependa de ningún host y funcione con cualquier cliente MCP, manteniendo revisores aislados. Q09 actualizada (la spec depreca *sampling* y *roots*) y nueva Q41.

**Prioridad:** 🔴 bloquea la arquitectura · 🟡 importante para el diseño · 🟢 se puede resolver con la propuesta por defecto

## Índice

| ID | Tema | Pregunta corta | Prioridad | Estado |
|----|------|----------------|-----------|--------|
| [Q01](#q01) | Identidad | ¿Nombre del producto y espacio de nombres de los contratos? | 🔴 | Resuelta |
| [Q02](#q02) | Identidad | ¿Dominio de los `$id` de los JSON Schemas? | 🟢 | Resuelta |
| [Q03](#q03) | Superficie MCP | ¿Una herramienta con tokens o herramientas tipadas? | 🔴 | Resuelta |
| [Q04](#q04) | Stack | ¿TypeScript sobre Node LTS? | 🟡 | Resuelta |
| [Q05](#q05) | Git | ¿Se acepta git en JS en lugar del binario `git`? | 🔴 | Resuelta |
| [Q06](#q06) | Git | ¿Dónde se escriben los objetos del candidato congelado? | 🔴 | Resuelta |
| [Q07](#q07) | Túnel | ¿Dónde vive el estado de RDD con el espejo del gateway y cómo se bloquea? | 🔴 | Resuelta |
| [Q08](#q08) | Git | ¿Qué hacer con funciones de git que no soportemos? | 🟡 | Resuelta |
| [Q09](#q09) | Revisores | ¿Qué backend ejecuta los revisores para que funcione con cualquier cliente MCP? | 🔴 | Resuelta |
| [Q10](#q10) | Revisores | ¿Qué proveedor LLM y qué política de datos? | 🔴 | Resuelta |
| [Q11](#q11) | Rendimiento | ¿Presupuestos de latencia y repositorio de referencia? | 🟡 | Resuelta |
| [Q12](#q12) | Alcance | ¿Se permite la revisión de repositorio cruzado y cómo se elige B? | 🟡 | Resuelta |
| [Q13](#q13) | Migración | ¿Qué pasa con el MCP `rdd` actual de SinergIA? | 🔴 | Resuelta |
| [Q14](#q14) | Consentimiento | ¿Relevar el sobre al agente o usar *elicitation* de MCP? | 🟡 | Resuelta |
| [Q15](#q15) | Harness | ¿Se reemplaza `managed_assets_outdated` por un digest de recursos? | 🟢 | Resuelta |
| [Q16](#q16) | Modo | ¿De dónde sale el interruptor global en local y en el gateway? | 🟡 | Resuelta |
| [Q17](#q17) | Harness | ¿Hace falta el equivalente del *stop-hook*? | 🟢 | Resuelta |
| [Q18](#q18) | Alcance | ¿Qué nivel de paridad exige la v1? | 🔴 | Resuelta |
| [Q19](#q19) | Fidelidad | Cuando la documentación y el código de referencia difieren, ¿cuál manda? | 🟢 | Resuelta |
| [Q20](#q20) | Marca | ¿Dónde vive la lista de términos prohibidos? | 🟢 | Resuelta |
| [Q21](#q21) | Legal | ¿Cómo cumplimos el aviso de la licencia MIT sin mencionar el origen? | 🔴 | Resuelta |
| [Q22](#q22) | Pruebas | ¿Se puede usar el binario de referencia como oráculo en CI? | 🟢 | Resuelta |
| [Q23](#q23) | Clientes | ¿Qué clientes MCP deben funcionar en la v1? | 🟡 | Resuelta |
| [Q24](#q24) | Plataformas | ¿Windows es obligatorio en modo local? | 🟢 | Resuelta |
| [Q25](#q25) | Revisores | ¿Qué modelo y esfuerzo usa cada rol? | 🟡 | Resuelta |
| [Q26](#q26) | Consentimiento | ¿Bastan los idiomas `en` y `es`? | 🟢 | Resuelta |
| [Q27](#q27) | Operación | ¿Qué observabilidad se expone al gateway? | 🟢 | Resuelta |
| [Q28](#q28) | Distribución | ¿Nombre del paquete, registro y repositorio? | 🟡 | Resuelta |
| [Q29](#q29) | Harness | ¿Cuál es la fuente de verdad del contrato del orquestador? | 🟡 | Resuelta |
| [Q30](#q30) | Túnel | ¿Quién define el protocolo del canal de *write-back* y bloqueos? | 🟡 | Resuelta |
| [Q31](#q31) | Clientes | ¿RDD está disponible para clientes sin conector? | 🟢 | Resuelta |
| [Q32](#q32) | Persistencia | ¿Qué retención tienen las autoridades escaladas o abandonadas? | 🟢 | Resuelta |
| [Q33](#q33) | UI | ¿Se incluye la MCP App de estado en la v1? | 🟢 | Resuelta |
| [Q34](#q34) | Revisores | ¿El refutador ejecuta pruebas alguna vez? | 🟢 | Resuelta |
| [Q35](#q35) | Riesgo | ¿Se mantiene la taxonomía de escalada 1–6? | 🟢 | Resuelta |
| [Q36](#q36) | Riesgo | ¿Se amplía el catálogo de rutas calientes y *sinks* a los lenguajes de la organización? | 🟡 | Resuelta |
| [Q37](#q37) | Concurrencia | ¿Dos sesiones pueden revisar el mismo repositorio a la vez? | 🟡 | Resuelta |
| [Q38](#q38) | Modo | ¿Cuándo aplica un cambio en el archivo del workspace? | 🟡 | Resuelta |
| [Q39](#q39) | Modo | ¿Cómo sabe el MCP qué nivel decidió? | 🟡 | Resuelta |
| [Q40](#q40) | Modo | ¿Carpeta de configuración en local y migración de `rddEnabled`? | 🟡 | Resuelta |
| [Q41](#q41) | Revisores | ¿Las lentes reciben contexto de un índice de impacto (CodeGraph o *code-review-graph*)? | 🟢 | Resuelta |

---

## Identidad y superficie

<a id="q01"></a>

### Q01 · Nombre del producto y espacio de nombres 🔴

**Contexto:** todo identificador de origen se renombra (esquemas, dominios de hash, rutas, variables y marcadores). El MCP actual de SinergIA usa `sinergia.review-integration/v2` y `SINERGIA_RDD`; en el PRD usamos `rdd.` como provisional.
**Pregunta:** ¿qué prefijo usamos? Opciones: `rdd.` neutro, `sinergia.` (alineado con el plugin actual) u otro nombre de producto.
**Propuesta:** `rdd.` para los contratos y `rdd` como nombre del servidor MCP, para no atar el motor a un plugin concreto. El harness de SinergIA lo consume sin problema.
**Impacto:** dominios de hash, rutas de persistencia (`<git-common-dir>/<ns>/`) y variables de entorno. Cambiarlo después de la v1 invalida identidades y estado.
**Respuesta:** (2026-12-04) "`rdd` neutro". Esquemas `rdd.*` (por ejemplo `rdd.review-integration/v2`), `<ns>` = `rdd` (ruta `<git-common-dir>/rdd/`), variable `RDD_ENABLED` y servidor MCP `rdd`. Coherente con D35 del gateway (sin identidad de SinergIA en los componentes).

<a id="q02"></a>

### Q02 · Dominio de los `$id` de los esquemas 🟢

**Propuesta:** `https://rdd.local/schema/...`, un identificador que no hace falta resolver. Si hay un dominio corporativo para publicar esquemas, lo usamos.
**Ajuste (2026-12-05), por Q28:** el repositorio migrará de GitHub a Azure Repos, así que los `$id` no se atan a ninguno de los dos. Formato: `https://rdd.local/schema/<nombre>/v<N>.json`, con la versión en la ruta. No se resuelve; si algún día se publican los esquemas, se agrega un alias sin cambiar el `$id`.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.

<a id="q03"></a>

### Q03 · Herramienta única con tokens o herramientas tipadas 🔴

**Contexto:** el motor devuelve `next_transition` con una `operation` y argumentos en tokens ordenados que el agente debe ejecutar **exactamente**. El MCP actual de SinergIA ya usa `review` con `command:[...]`, y el harness está escrito para eso.
**Opciones:**

1. Una sola herramienta `review({command:string[]})`, fiel al contrato de tokens.
2. Una herramienta por verbo con esquema tipado (`review_start({...})`). Es más fácil de descubrir, pero obliga a traducir tokens a campos y rompe la regla de "ejecutar tokens sin reconstruirlos".
3. Híbrido: la herramienta `review` es la canónica y se agregan herramientas tipadas solo para las lecturas (`mode status`, `capabilities`, `assess`).
**Propuesta:** opción 3.
**Respuesta (2026-12-04):** "Híbrido". `review({command: string[]})` es la herramienta canónica del ciclo y ejecuta los tokens de `next_transition` sin reconstruirlos. Se agregan herramientas tipadas solo para lecturas: `review_mode_status`, `review_capabilities` y `review_assess`. Ninguna herramienta acepta `cwd` del cliente: el workspace lo fija el arranque (PRD §8.1 y §12.3).

<a id="q04"></a>

### Q04 · Stack 🟡

**Contexto:** el gateway es TS sobre Node LTS (D1, D6), y para los MCPs custom el lenguaje es libre (D16). La restricción "sin binarios extras" descarta Go compilado como dependencia del usuario, pero no en el servidor.
**Propuesta:** TypeScript sobre Node LTS, publicado como paquete npm. Es el runtime que ya exige el plugin y permite compartir tipos con el `tunnel-protocol` del gateway.
**Evidencia (2026-12-04):** gateway D1 (TS propio), D6 y §4 (Node LTS sobre APIs web estándar), spikes G1/G3 en Node 24 con el SDK oficial MCP, y D32 (paquetes instalados con pnpm, nunca con npm, con scripts de build apagados salvo los aprobados en `allowBuilds`).
**Propuesta ajustada:** TypeScript sobre **Node 24 LTS** como mínimo (`engines: >=24`), APIs web estándar y SDK oficial de MCP. **pnpm** como gestor de paquetes (D32), con `allowBuilds` en `pnpm-workspace.yaml`. El paquete se publica en el registro npm **compilado a JS**, porque Node no quita tipos de archivos dentro de `node_modules`; en desarrollo y pruebas se ejecuta TS directo.
**Respuesta:** (2026-12-04) aceptada con el detalle del usuario: "se usaria pnpm en vez de npm". Resuelta.

## Git y workspace remoto

<a id="q05"></a>

### Q05 · Git en JS en lugar del binario `git` 🔴

**Contexto:** el motor de referencia congela el candidato con `GIT_INDEX_FILE` temporal + `git add -u` + `git write-tree`, y usa `git` para diffs, refs y objetos. En el gateway, el proceso no tiene el repositorio en disco, y "sin binarios extras" impide depender de `git` en el equipo.
**Pregunta:** ¿aceptamos una implementación de git en JS (por ejemplo *isomorphic-git*, MIT) sobre un FS inyectable, local o por el túnel? ¿O el binario `git` del equipo del usuario cuenta como permitido en modo local?
**Propuesta:** git en JS en ambos modos, con un solo camino de código. El spike F0 valida que los árboles sean idénticos a los de `git write-tree`.
**Respuesta:** (2026-12-04) "Git en JS en ambos modos". Un solo camino de código sobre un FS inyectable (local o túnel), sin depender del binario `git`. El spike F0 compara contra `git write-tree`; lo que no se soporte se rechaza con un código tipado ([Q08](#q08)).

<a id="q06"></a>

### Q06 · Dónde se escriben los objetos del candidato 🔴

**Contexto:** `git write-tree` escribe blobs y árboles en `.git/objects` del usuario. Es inocuo (objetos sueltos que `gc` limpia), pero es una escritura fuera de `<ns>/`.
**Opciones:**

1. Escribir en `.git/objects`, igual que la referencia. Exige que el canal tenga escritura sobre `objects/**`.
2. Un almacén privado `<git-common-dir>/<ns>/objects`, como *alternate*. El canal solo escribe bajo `<ns>/**`.
**Propuesta:** opción 2. Reduce el permiso del canal y no ensucia el repositorio; las identidades (SHA de árbol) son las mismas.
**Respuesta:** (2026-12-04) "Almacén privado bajo `<ns>/`". Los objetos van a `<git-common-dir>/<ns>/objects`, que usa los objetos del repositorio como *alternate* de solo lectura, sin modificar ningún archivo del repo. El canal solo escribe bajo `<ns>/**`.

<a id="q07"></a>

### Q07 · Bloqueos por el túnel 🔴

**Contexto:** la referencia usa `flock`/`LockFileEx`, que no funcionan sobre un FS remoto. Además se necesita un bloqueo de mantenimiento compartido o exclusivo con timeout de 2 s.
**Propuesta:** el canal `workspace` expone `lock.acquire/renew/release` con TTL, y el conector los respalda con bloqueos reales del SO en el equipo. Así también conviven con una instancia local (stdio) del mismo MCP sobre el mismo repositorio.
**Pregunta adicional:** ¿el gateway acepta agregar esta operación al protocolo del túnel?
**Hallazgo (2026-12-04):** el gateway adoptó un espejo efímero por sesión, de una sola vía (spikes G6 y G8), en lugar de un sistema de archivos remoto. La pregunta se reformuló: dónde vive el estado de RDD en modo gateway y cómo se bloquea.
**Respuesta (2026-12-04):** "Write-back acotado a `<ns>/`". Las fuentes y `.git` se leen del espejo; `<git-common-dir>/<ns>/**` vive en el equipo del usuario y se lee y escribe solo por un canal de *write-back* del conector, que también respalda los leases con bloqueos reales del SO. Ambos modos comparten el mismo estado. Hay que acordar este canal con el gateway (PRD §11).

<a id="q08"></a>

### Q08 · Funciones de git no soportadas 🟡

**Contexto:** índice v4, *split index*, *sparse checkout*, `core.autocrlf`, filtros `clean/smudge`, LFS, submódulos y *worktrees* múltiples.
**Propuesta original:** soportar *worktrees* y submódulos como rutas *gitlink*. Ante cualquier otra función que cambie bytes o el índice y no esté soportada, detenerse con un código tipado (`repository_feature_unsupported`) antes de crear autoridad. Nunca aproximar.
**Hallazgo (2026-12-04, DeepWiki sobre isomorphic-git):** `GitIndex` solo acepta el índice v2 y no lee extensiones; aplica `core.autocrlf` pero no hay evidencia de `.gitattributes`; no soporta filtros, LFS, *split index* ni *sparse checkout*; reconoce gitlinks sin recorrerlos; sigue `gitdir:` pero no lee `commondir`. Depender solo de él rechazaría repositorios comunes (v3 con `git add -N`, v4 con `feature.manyFiles`).
**Propuesta ajustada:**

1. Lector de índice propio para v2, v3 y v4 (RDD nunca escribe el índice real, I1). isomorphic-git queda para objetos, *packfiles* y refs; el índice temporal se escribe en v2.
2. Extensiones con la regla de git: las que empiezan en mayúscula son opcionales y se ignoran (`TREE`, `REUC`, `UNTR`, `FSMN`, `EOIE`, `IEOT`); las que empiezan en minúscula son obligatorias y se rechazan (`link` = *split index*, `sdir` = *sparse index*).
3. Soportado: worktrees enlazados (resolución propia de `gitdir:` y `commondir`), submódulos como gitlinks sin recorrerlos, `core.autocrlf` y los atributos `text`, `eol`, `-text` y `binary`.
4. Rechazo con `repository_feature_unsupported` y el nombre de la función: entradas *skip-worktree* (*sparse checkout*), extensiones obligatorias y los atributos `filter=` (LFS, `clean/smudge`), `ident` y `working-tree-encoding`.
5. El rechazo solo aplica a las rutas que cambian en el candidato: las demás toman su blob del índice sin rehashear.
6. Nunca se ejecutan programas externos: los filtros `clean/smudge` quedan fuera por seguridad, igual que `core.fsmonitor`.
7. LFS nativo en la v1.1: el puntero (SHA-256 y tamaño) se calcula sin ejecutar `git-lfs`.
8. El spike F0 agrega casos con índice v3/v4, CRLF y un worktree enlazado, comparando contra `git write-tree`.
**Alternativas descartadas:** binario `git` (rompe Q05 y el gateway) y solo isomorphic-git (rechaza índices v3/v4).
**Respuesta:** (2026-12-04) "sí acepto" (propuesta ajustada, con LFS nativo para la v1.1). Resuelta.

<a id="q11"></a>

### Q11 · Presupuestos de latencia y repositorio de referencia 🟡

**Propuesta:** `assess` p95 < 1 s en local y < 3 s por el túnel, y START < 20 s por el túnel, sobre un repositorio de referencia de unos 5 000 archivos con un cambio de 30 archivos. ¿Qué repositorio real de la organización usamos para medir?
**Respuesta:** (2026-12-04) Se usa la copia local del repositorio de origen en `assets/<origen>/`, que es más grande que la de los spikes del gateway (verificado: 2 901 archivos versionados, 64 MB sin `.git` y `.git` de 99 MB, contra 1 839 archivos, 25 MB y 75 MB en G6/G8), con un cambio sintético de 30 archivos. La copia de los spikes queda como segunda referencia para comparar con las cifras del espejo. Presupuestos, sin contar el tiempo del LLM: `assess` p95 < 1 s en local y < 1,5 s en el gateway; START p95 < 10 s en local y < 20 s en el gateway; STATUS p95 < 500 ms en local y < 1 s en el gateway (siempre con el espejo ya sincronizado).

<a id="q30"></a>

### Q30 · Protocolo del canal de *write-back* y bloqueos 🟡

**Contexto original:** el gateway planea un paquete `tunnel-protocol/` compartido. RDD necesitaba lectura en lote, escritura atómica, `rename`, borrado acotado y leases sobre un canal `workspace`.
**Hallazgo (2026-12-04):** tras [Q07](#q07), RDD lee fuentes y `.git` del espejo efímero; del túnel solo necesita el canal de *write-back* acotado a `<git-common-dir>/<ns>/**` (`read`, `writeAtomic`, `rename`, `mkdir -p`, `unlink`, `rmdir`) y los bloqueos (`lock.acquire/renew/release`) respaldados por el SO. El gateway aún no ha definido ese protocolo (sus spikes G6 y G8 cubren solo el espejo). La pregunta se reformuló: quién es dueño de ese protocolo.
**Propuesta:** el gateway es dueño y lo publica como capacidad **genérica** en `tunnel-protocol/`, declarada por cada MCP en su manifiesto (`write-back: [...]`, `locks: true`), sin nada específico de RDD. RDD lo consume y aporta los requisitos de [§11 del PRD](../PRD.md#11-acceso-remoto-al-workspace) como issue del gateway (operaciones, atomicidad, hash de contenido en cada respuesta, prohibiciones y TTL de leases). Mientras no exista, RDD trabaja contra sus puertos `AuthorityStorePort` y `LockPort`, con adaptador local (`fs` y bloqueos del SO) y un adaptador `tunnel` falso para pruebas, así la v1 local no se bloquea.
**Alternativa descartada:** que RDD sea dueño del protocolo; es más rápido, pero ata el conector al contrato de un solo MCP y choca con D16.
**Respuesta:** (2026-12-04) "ok" a la propuesta. Resuelta.

<a id="q37"></a>

### Q37 · Dos sesiones sobre el mismo repositorio 🟡

**Contexto:** con `per-session`, dos sesiones (o una local y una remota) pueden apuntar al mismo `git common dir`.
**Propuesta original:** se permite. Los bloqueos ([Q07](#q07)) y el compare-and-set de revisión (I3) ya cubren la concurrencia, y los linajes son independientes por worktree.
**Hallazgo (2026-12-04):** el PRD cubre escritores en conflicto (I3), instancias local y remota (bloqueos del SO por el conector, §11) y espejos desfasados (frescura, §11), pero no define qué recibe un segundo START no idéntico sobre el mismo worktree y objetivo: podría crear dos linajes paralelos sobre los mismos bytes (doble costo de LLM, dos consentimientos, dos autoridades).
**Propuesta ajustada:** se permiten varias sesiones por repositorio, con **una sola transacción activa por (worktree, objetivo)**, garantizada con un bloqueo exclusivo durante START. Un START idéntico devuelve `replayed`; uno no idéntico devuelve un `stop` tipado (nombre provisional `transaction_already_bound`) con el linaje existente, para que el agente se ligue por STATUS. Cambios o worktrees distintos siguen con linajes independientes.
**Alternativa descartada:** permitir linajes paralelos sobre el mismo candidato; más simple, pero duplica costo y consentimientos.
**Respuesta:** (2026-12-04) "ok propuesta" (la ajustada). Resuelta.

## Revisores

<a id="q09"></a>

### Q09 · Backend de revisores agnóstico del cliente 🔴

**Contexto:** la referencia lanza `claude --print --tools ""` como subproceso. Eso es un binario del host, no se puede usar en el servidor del gateway y solo cubre los hosts con adaptador compilado.
**Decisión del usuario (2026-12-04):** "el RDD no debe depender de copilot, vscode, claude o algun otro debemos de encontrar una forma que sea compatible con cualquier sistema que soporte el estándar mcp, lo que si es que la magia el RDD para que funcione bien es que este funciona ya que siempre se levanta en un proceso aparte sin memoria, contexto es decir un entorno aislado para que haga bien su analisis".
**Evidencia nueva:** la spec MCP `2026-07-28` depreca *sampling* y *roots* (SEP-2577) y recomienda integrar directamente las API de los proveedores LLM.
**Opciones:**

1. *Sampling* MCP. Deprecado y con soporte limitado en clientes.
2. API LLM sin estado desde el servidor, con adaptadores de proveedor (compatible con OpenAI, Anthropic, `llm-gateway`, Ollama local).
3. Relé del host: el servidor materializa el prompt, el agente lanza un subagente sin herramientas y devuelve la salida cruda con `--input`.
4. En local, conservar el subproceso `claude`. Rompe "solo MCP" y ata RDD a un host.
**Aclaraciones del usuario (2026-12-04):** "yo quieri que sea lo más plug & play posible que use el mcp y ya ese sepa que proveedor lo esta usando para que pueda usar el RDD en procesos aislados sin problema". Y después: "no quiero hacer algo que se depreque fácilmente ni que toque estar actualizandolo por cada actualizacion o para dar soporte a uno proveerdor quiero usar solo standar el mcp que nos permita solucionar ese problema de forma estandar para que sirva para todos los proveedores que soporte mcp".
**Evidencia adicional:** el SEP-2577 rechaza llevar *sampling* a una extensión y ninguna extensión oficial da completions al servidor, así que el estándar no ofrece ninguna forma de usar el modelo del host. La *elicitation* en modo URL está activa y la spec la define para credenciales de terceros. El SDK de Copilot soporta servidores MCP stdio y HTTP con `cwd` propio; tiene *elicitation* en modo formulario comprobada, pero no hay evidencia del modo URL.
**Decisión (2026-12-04, confirmada por el usuario: "si, actualiza el PRD y la Q09"):** solo la opción 2 (`llm-api` con el protocolo compatible con OpenAI). La conexión del proveedor se hace por *elicitation* en modo URL, con el enlace en el `stop` tipado como respaldo, o con una credencial de servicio en el gateway. Se descartan la 1 (*sampling*), la 3 (relé del host) y la 4 (subproceso del CLI del host), además de cualquier adaptador por CLI: dependen de un host y habría que mantenerlos en cada versión. Detalle en [PRD §12](../PRD.md#12-ejecución-de-revisores).
**Respuesta:** Resuelta (ver decisión).

<a id="q10"></a>

### Q10 · Proveedor LLM y política de datos 🔴

**Contexto:** con el backend `llm-api`, el diff del candidato (hasta 200 KiB por rol) sale hacia un proveedor.
**Preguntas:** ¿qué proveedor y qué modelos están aprobados? ¿El `llm-gateway` propio será el único punto de salida? ¿Quién paga y con qué credenciales: de servicio en el gateway o del usuario por *passthrough* (D3)? ¿Hay repositorios que no puedan enviarse nunca?
**Propuesta original:** solo a través del `llm-gateway`, con credencial de servicio, y una lista de exclusión por repositorio en la configuración (`settings`).
**Hallazgo (2026-12-04):** el proyecto `llm-gateway` todavía no existe (la carpeta está vacía).
**Respuesta parcial (2026-12-04) · credencial:** "Del usuario, D3/D8". Cada usuario conecta su propio proveedor una vez; la clave queda en el llavero del sistema operativo (D8) y en el gateway viaja en *passthrough* por headers sin persistirse (D3). No depende del `llm-gateway`.
**Respuesta parcial (2026-12-04) · proveedores:** "Libre con allowlist opcional". Por defecto se acepta cualquier endpoint compatible con OpenAI que conecte el usuario. La organización puede fijar en el nivel global una allowlist de `base_url` y modelos; si existe, gana sobre la elección del usuario.
**Respuesta parcial (2026-12-04) · exclusión:** "Reusar el interruptor RDD". Un repositorio sensible apaga RDD en su archivo de workspace o por clon; como el repositorio solo puede apagar (`global-off-wins`), nunca se envía nada. No se agrega una lista de exclusión aparte.
**Respuesta:** Resuelta (credencial del usuario con D3/D8, proveedores libres con allowlist global opcional, exclusión por el interruptor RDD).

<a id="q25"></a>

### Q25 · Modelo y esfuerzo por rol 🟡

**Contexto:** la referencia elige el modelo del revisor según la asignación de fases del usuario.
**Propuesta:** configuración `reviewer.models` por rol (lente, refutador, validador) con un valor por defecto, en los niveles global y workspace. Queda congelada en la autoridad al hacer START (inmutabilidad I4).
**Ajuste (2026-12-05), por [Q09](#q09):** como los revisores usan `llm-api` compatible con OpenAI, cada rol se define con `model` (identificador del modelo en el proveedor conectado) y `reasoning_effort` opcional, que solo se envía si el proveedor lo acepta. Un único valor por defecto para todos los roles basta para funcionar. Lo congelado en la autoridad es lo que se usa, aunque cambie la configuración durante la revisión.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.

<a id="q41"></a>

### Q41 · Contexto de impacto para las lentes 🟢

**Contexto:** *code-review-graph* y CodeGraph calculan llamadores, dependientes y pruebas afectadas de un cambio. RDD hoy solo envía el diff y los archivos del candidato.
**Propuesta:** no en la v1. En una fase posterior, un puerto opcional `ImpactContextPort` que agrega un resumen de impacto al contexto de cada lente, dentro del mismo presupuesto de 200 KiB y calculado sobre el árbol congelado, nunca sobre el worktree vivo.
**Detalle (2026-12-05):** el puerto es opcional; sin indexador disponible la revisión funciona igual que en la v1.
**Respuesta:** (2026-12-05) "ok propuesta". Resuelta.

<a id="q34"></a>

### Q34 · Refutador con ejecución de pruebas 🟢

**Propuesta:** no. En la referencia, el *probe* ejecutable solo existía con Codex en un *sandbox*. Aquí el refutador siempre marca `probe unavailable`.
**Refuerzo (2026-12-05), por [Q09](#q09):** los revisores son llamadas sin estado a `llm-api`, sin entorno donde ejecutar, y ejecutar código del usuario en el gateway sería un riesgo sin *sandbox* dedicado. El refutador refuta solo leyendo los árboles congelados; los bloqueos deterministas siguen la rama sin refutador del contrato de referencia. Un *probe* en *sandbox* (solo modo local) queda como posible evaluación para la v1.1 si los falsos positivos duelen.
**Respuesta:** (2026-12-05) "ok propuesta". Resuelta.

## Alcance y migración

<a id="q13"></a>

### Q13 · Relación con el MCP `rdd` actual de SinergIA 🔴

**Contexto:** el plugin ya trae `scripts/rdd/entry.mjs`, que es una implementación simplificada. Sus instrucciones de harness (`06-receipt-driven-development`) usan `rdd.review`, `sinergia.review-integration/v2`, `SINERGIA_RDD` y `.sinergia/config.json` (`rddEnabled`).
**Preguntas:** ¿el nuevo MCP **reemplaza** al actual en el plugin? ¿Hay que mantener compatibilidad de nombres con las instrucciones ya publicadas, o se reescriben? ¿Hay estado escrito por el MCP actual que haya que respetar?
**Propuesta:** reemplazo completo con el mismo nombre de servidor (`rdd`) y de herramienta (`review`). Se reescriben las instrucciones del harness con el nuevo espacio de nombres y no se migra estado: las revisiones abiertas se terminan con el MCP viejo o se abandonan.
**Respuesta:** (2026-12-04) "Reemplazo completo". El nuevo MCP ocupa el servidor `rdd` y la herramienta `review`; las instrucciones del harness se reescriben con el nuevo espacio de nombres (ver [Q01](#q01)); no se migra estado ni hay alias de compatibilidad. Las revisiones abiertas se terminan con el MCP viejo antes de actualizar, o se abandonan.

<a id="q18"></a>

### Q18 · Nivel de paridad de la v1 🔴

**Contexto:** la paridad completa incluye `staged`, overlay, selección de no rastreados, límites de commits, recuperación/reparación con autorizaciones de mantenedor, repositorio cruzado y el contrato v1 congelado.
**Pregunta:** ¿la v1 es el P0 del PRD (el ciclo completo sobre el worktree actual) o tiene que incluir todo el P1? ¿Necesitamos el contrato `review-integration/v1` (congelado) o solo el v2?
**Propuesta:** la v1 es P0 + solo el contrato v2; P1 en la v1.1. `--base-ref/--committed-only` sube a P0 si el flujo ODD de commits por unidad de trabajo es crítico desde el inicio.
**Respuesta (2026-12-04):** "P0 + committed-only, v2". La v1 es el P0 completo más la revisión de rangos de commits (`--base-ref`/`--committed-only` y límites de commits; RF-A4 sube a P0), solo con el contrato v2. El resto de P1 (`staged`, overlay, no rastreados, `recover`/`repair`/`reopen`, repositorio cruzado y `forecast`) queda para la v1.1. El contrato v1 congelado no se implementa.

<a id="q12"></a>

### Q12 · Repositorio cruzado 🟡

**Contexto:** la referencia permite que una sesión en A revise un objetivo en B con autorización explícita. En el gateway, el túnel solo expone el workspace de la sesión.
**Propuesta original:** en local, se permite B solo si está bajo una raíz autorizada en la configuración. En el gateway queda fuera de la v1, salvo que el conector exponga varios workspaces.
**Contexto nuevo (2026-12-04):** [Q18](#q18) dejó el repositorio cruzado en la v1.1; [Q03](#q03) prohíbe `cwd` del cliente; [Q07](#q07) limita el gateway al espejo y al *write-back* de la sesión.
**Propuesta ajustada:**

1. **v1:** la función no existe; `capabilities` no la anuncia y no hay parámetro para pedirla.
2. **v1.1:** B se elige por **nombre** de una lista que publica el servidor, nunca por ruta.
   - Local: raíces permitidas con `--allow-root <dir>` (repetible); B debe resolverse (`realpath`, sin symlinks que escapen) dentro de una de ellas y ser un worktree de git.
   - Gateway: solo workspaces que el conector espeja en la misma sesión (por ejemplo, multi-raíz de VS Code), cada uno con su espejo y su *write-back* acotado a su `<ns>/`.
3. La autorización la da el humano: el sobre de consentimiento de START nombra a B y se acepta por candidato.
4. Elegido B, queda como raíz del ciclo hasta la quema (E3) y manda su archivo de modo (RF-M7).
**Respuesta:** (2026-12-04) "ok propuesta" (ajustada). Resuelta.

<a id="q19"></a>

### Q19 · Diferencias entre documentación y código de referencia 🟢

**Contexto:** por ejemplo, la documentación dice que no sobrevive ninguna lápida tras la quema, pero el código deja un hecho `terminal-consumption` de deduplicación.
**Propuesta:** manda el código, porque es el comportamiento observable. Cada brecha se registra en un anexo del PRD.
**Ajuste (2026-12-05):**

1. Por defecto manda el código (comportamiento observable), coherente con [Q22](#q22): el oráculo diferencial compara contra lo que el binario hace.
2. Excepción: si el código viola una garantía de seguridad o un invariante del PRD, no se replica; se decide caso por caso y se marca como divergencia intencional.
3. Cada brecha va a un anexo del PRD con ID, lado elegido (código o documentación) y una línea de motivo. El comparador de Q22 lee ese anexo para no reportar divergencias intencionales como fallos.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.

<a id="q23"></a>

### Q23 · Clientes MCP de la v1 🟡

**Propuesta original:** Claude Code (stdio y remoto) y VS Code/Copilot (*sampling*). Claude Desktop, Codex y OpenCode quedan como "mejor esfuerzo", sin pruebas e2e en la v1.
**Hallazgo (2026-12-05):** la propuesta original quedó obsoleta tras [Q09](#q09): se descartó *sampling* y los revisores usan `llm-api` desde el servidor. RDD ya no necesita nada del cliente para revisar; solo herramientas MCP y, si existe, *elicitation* (formulario para el consentimiento, URL para conectar el proveedor), con relé o `stop` tipado como respaldo.
**Propuesta ajustada:**

1. Soporte garantizado en la v1, con pruebas e2e: Claude Code y VS Code/Copilot, por stdio y por HTTP remoto (gateway).
2. Suite de conformidad en CI con un cliente MCP genérico del SDK oficial, en dos perfiles: con *elicitation* y sin ella. Cubre por contrato a cualquier cliente que cumpla el estándar.
3. Mejor esfuerzo, sin e2e: Claude Desktop, Codex, OpenCode y el resto.
4. `capabilities` informa el canal que se usará (`elicitation` o `relay`), para que la degradación nunca sea silenciosa.
**Alternativa descartada:** e2e de todos los clientes en la v1; caro de mantener y no aporta más que la suite de conformidad, porque el servidor no tiene código por host.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.

<a id="q24"></a>

### Q24 · Windows en modo local 🟢

**Propuesta:** sí: rutas, bloqueos (`LockFileEx` vía conector o librería) y finales de línea. Se prueba en CI.
**Nota (2026-12-05):** coherente con [Q07](#q07) (en remoto el conector respalda los leases con bloqueos reales del SO) y con PRD §`LockPort` y la lista de sistemas operativos.
**Respuesta:** (2026-12-05) "ok propuesta". Resuelta.

<a id="q31"></a>

### Q31 · Clientes sin conector 🟢

**Propuesta:** RDD no está disponible para clientes sin conector (CI, agentes en la nube), porque necesita el workspace. `capabilities` lo informa con un código tipado.
**Aclaración (2026-12-05):** el usuario preguntó "pero no entinedo, entonces RDD no funcionará desde el mcp gateway remoto?". Sí funciona: el modo remoto normal (PRD E2, §11) usa el conector del gateway en el equipo del usuario, que espeja el workspace y ejecuta el *write-back* y los bloqueos. Q31 solo cubre una sesión del gateway **sin conector activo**.
**Propuesta ajustada:**

1. Gateway con conector activo: RDD completo (modo remoto normal).
2. Gateway sin conector en esa sesión (cliente web o agente en la nube que entra por HTTP sin conector): `capabilities` informa `workspace_unavailable`; los verbos mutantes devuelven `stop` tipado sin mutar. No hay respaldo que suba el repo por otra vía.
3. Modo local (`stdio`): funciona donde el repo esté en disco del proceso, incluido un agente en la nube con el repo clonado en su sandbox.
4. CI queda fuera de alcance: RDD lo usa el agente durante el desarrollo.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.

## Consentimiento, modo y harness

<a id="q14"></a>

### Q14 · Consentimiento: relevar o *elicitation* 🟡

**Contexto:** la referencia releva el sobre `consent/v3` al agente, que lo presenta como *Lossless Blocking Prompt*. MCP tiene `elicitation/create` para preguntar al usuario desde el servidor.
**Propuesta original:** se releva por defecto (es lo que espera el harness) y se usa *elicitation* solo si el cliente la anuncia y la configuración lo habilita. Nunca hay *latch* de TTY.
**Hallazgo (2026-12-04):** el relé no garantiza que responda el humano: un agente mal instruido puede contestar `granted` por su cuenta. La *elicitation* no está deprecada en la spec `2026-07-28` (el SEP-2577 solo depreca *sampling* y *roots*), el modo formulario es válido porque el consentimiento no es un secreto, y el SDK de Copilot ya lo soporta. El spike G1 del gateway mostró que el relé envía las peticiones servidor→cliente por el stream GET sin asociarlas a la petición de origen.
**Propuesta ajustada:**

1. Si el cliente declara *elicitation*, el consentimiento se pide por formulario de *elicitation* con el contenido del sobre `consent/v3`.
2. Si no la declara, se releva por el agente (*Lossless Blocking Prompt*), como en la referencia, para cumplir RF-T4.
3. La autoridad registra `consent_channel: elicitation | relay` para auditoría.
4. Nunca hay *latch* de TTY.
5. Se pide al gateway, junto con el issue de [Q30](#q30), asociar las peticiones servidor→cliente a la petición de origen.
**Alternativa descartada:** solo relé; más simple, pero el consentimiento queda a merced del agente.
**Respuesta:** (2026-12-04) "ok propuesta" (ajustada). Resuelta.

<a id="q16"></a>

### Q16 · Origen del interruptor global 🟡

**Contexto:** la referencia guarda el modo global en `~/<ns>/state.json`; SinergIA usa `SINERGIA_RDD=off` y `.sinergia/config.json`; el gateway propone `settings` con `global-off-wins` (D17).
**Propuesta:** en local, `RDD_ENABLED`, y si no está, `~/.<ns>/state.json`. En el gateway, el valor del usuario en el dashboard; ahí `mode --scope global` no escribe. Falta que el gateway defina si "global" es del usuario, de la organización o de ambos (Q59 del gateway).
**Respuesta (parcial, 2026-12-01):** RDD se puede activar a nivel global y por workspace, con variables a nivel de proyecto como se especificó en el gateway (D17, `global-off-wins`). Ver RF-M en el PRD. Queda abierto el origen exacto del nivel global.
**Hallazgo (2026-12-04):** la Q59 del gateway sigue pendiente; su propuesta es manifiesto → global del usuario (dashboard) → workspace, con `global-off-wins` para RDD y la ACL por encima de todo, y entrega al proceso solo el valor ya combinado. Con solo el combinado, RDD no puede decir qué nivel decidió ([Q39](#q39)).
**Propuesta ajustada:**

1. El global es **del usuario**. El control de la organización no es un nivel: se hace con la ACL (quitarle RDD al cliente).
2. Local: `RDD_ENABLED`, y si no está, `~/.<ns>/state.json`; `mode --scope global` escribe solo ese archivo.
3. Gateway: el global sale del dashboard; `mode --scope global` no escribe y responde un `stop` tipado con el enlace al dashboard (RF-M5).
4. Se pide al gateway entregar el valor de cada nivel por separado (`global`, `workspace`), no solo el combinado; RDD aplica `global-off-wins` y reporta la fuente que decide. Va en el mismo issue que [Q30](#q30) y [Q14](#q14).
**Respuesta (2026-12-04):** "ok propuesta" (ajustada). Resuelta.

<a id="q38"></a>

### Q38 · Cuándo aplica un cambio en el workspace 🟡

**Contexto:** el MCP actual lee `rddEnabled` en cada operación. El gateway propone leer el archivo al abrir la sesión y aplicar los cambios en la siguiente (Q59 del gateway, pendiente).
**Propuesta original:** en local se lee en cada operación. En el gateway, un OFF aplica de inmediato, releyendo el archivo por el canal `workspace` antes de mutar, y un ON aplica en la siguiente sesión. Si el gateway mantiene solo la lectura al abrir, para apagar en caliente queda `mode disable --scope clone`.
**Hallazgo (2026-12-04):** tras [Q07](#q07) no hay canal `workspace`: el gateway da un espejo efímero del worktree, y `.platform-agentic/settings.json` está en el espejo. §11 ya exige espejo al día antes de `assess` y START. Leerlo en caliente es seguro en ambos sentidos: un OFF solo apaga, un ON nunca vence un OFF global y el modo ya está activo por defecto; un valor inválido cuenta como OFF (RF-M2).
**Propuesta ajustada:**

1. Nivel workspace: se relee antes de cada verbo que muta, en local del disco y en el gateway del espejo fresco; los cambios aplican de inmediato en ambos sentidos.
2. Nivel global: en local se relee en cada verbo; en el gateway llega al abrir la sesión y un cambio aplica en la siguiente.
3. Nivel clon: aplica de inmediato en ambos modos (canal de *write-back*); es el camino para apagar al instante en el gateway.
4. RDD solo lee su clave `capabilities.rdd.enabled` y la valida como booleano; cualquier otro valor es OFF.
**Respuesta:** (2026-12-04) "ok propuesta" (ajustada). Resuelta.

<a id="q39"></a>

### Q39 · Qué nivel decidió, en el gateway 🟡

**Contexto:** según §18 del gateway, al proceso solo le llega el valor final combinado. Con eso, `mode status` no puede decir si apagó el usuario o el repositorio, y `rdd_disabled` no puede indicar dónde reactivar.
**Propuesta original:** pedir al gateway que entregue también la fuente: `RDD_ENABLED` y `RDD_ENABLED_SOURCE` (`default`, `global` o `workspace`). Requiere un cambio en el diseño de §18.
**Hallazgo (2026-12-04):** [Q16](#q16) (punto 4) ya pide al gateway el valor de cada nivel por separado, y [Q38](#q38) hace que RDD lea el nivel workspace del espejo fresco y el nivel clon de su propio *write-back*. Así, el único dato que RDD no puede obtener por sí mismo es el global del usuario; con él, RDD calcula la fuente sin que el gateway la combine.
**Propuesta ajustada:**

1. No se pide `RDD_ENABLED_SOURCE`. El gateway entrega solo el global del usuario como tri-estado (`on`, `off` o sin definir), porque "sin definir" es lo que permite reportar `default`.
2. RDD combina los niveles y reporta la fuente que decide, en este orden: `global` (OFF), `clone` (OFF), `workspace` (OFF), y `default` si nadie eligió. Es el mismo cálculo en local y en el gateway.
3. `rdd_disabled` lleva una continuación según la fuente: `global` en el gateway → enlace al dashboard (RF-M5); `global` en local → `mode enable --scope global`; `workspace` → editar `capabilities.rdd.enabled` en el archivo de settings; `clone` → `mode enable --scope clone`.
4. Si el gateway solo entrega el combinado (el issue no se acepta), `mode status` reporta `source: unknown` y la continuación lista los tres caminos; nunca se inventa una fuente.
**Alternativa descartada:** `RDD_ENABLED_SOURCE` del gateway; duplica la regla `global-off-wins` en dos lugares y no conoce el nivel clon.
**Respuesta:** (2026-12-04) "ok propuesta" (ajustada). Resuelta.

<a id="q40"></a>

### Q40 · Carpeta en local y migración de `rddEnabled` 🟡

**Contexto:** la carpeta por defecto es `.platform-agentic` y se cambia desde el dashboard (Q60 del gateway, pendiente). En local no hay dashboard, y hoy los workspaces usan `.sinergia/config.json` con `rddEnabled`.
**Propuesta original:** en local, el argumento `--settings-dir` del MCP, con `.platform-agentic` por defecto. Durante la migración se lee también `rddEnabled`; si los dos archivos existen, cualquier OFF gana. La v1 solo admite `enabled` por workspace.
**Hallazgo (2026-12-04):** [Q13](#q13) decidió reemplazo completo, sin alias de compatibilidad. Leer `rddEnabled` como configuración normal contradice esa decisión. Pero ignorarlo tiene un riesgo real: un repositorio que hoy apagó RDD con `rddEnabled: false` (o un usuario con `SINERGIA_RDD=off`) quedaría encendido sin aviso al actualizar. Un OFF perdido es peor que un OFF de más.
**Propuesta ajustada:**

1. Local: argumento `--settings-dir` del MCP, relativo al worktree, con `.platform-agentic` por defecto. Gateway: lo define el dashboard (Q60 del gateway).
2. La v1 solo lee `capabilities.rdd.enabled` por workspace (ya fijado en [Q38](#q38)).
3. Lo heredado no es configuración, es una red de seguridad que **solo apaga**: si `.sinergia/config.json` tiene `rddEnabled: false`, o `SINERGIA_RDD=off` está definido, cuenta como OFF en su nivel (workspace o global). `rddEnabled: true` se ignora; nunca enciende nada.
4. Cuando decide un valor heredado, la fuente lleva el sufijo `-legacy` (`workspace-legacy`, `global-legacy`) y `mode status` devuelve un aviso tipado `legacy_setting_detected` con la clave nueva equivalente. El MCP nunca escribe ni borra el archivo viejo.
5. La red de seguridad se elimina en la siguiente versión menor tras la v1; la fecha va en el CHANGELOG.

**Alternativa descartada:** ignorar lo heredado, como pide Q13 al pie de la letra; es más limpio, pero puede encender RDD donde alguien lo apagó a propósito.
**Respuesta:** (2026-12-04) "No quiero darle soporte a SinergIA; el RDD anterior solo lo usé yo y sé cuáles llevarían RDD y cuáles no". Se descarta la red de seguridad (puntos 3–5) y se aplica [Q13](#q13) al pie de la letra:

1. Local: `--settings-dir` del MCP, relativo al worktree, con `.platform-agentic` por defecto. Gateway: lo define el dashboard (Q60 del gateway).
2. Solo se lee `capabilities.rdd.enabled`. `.sinergia/config.json` (`rddEnabled`) y `SINERGIA_RDD` se ignoran por completo; no hay fuentes `-legacy` ni aviso de migración.
3. El único usuario del MCP anterior migra a mano los repositorios que deban quedar en OFF.

Resuelta.

<a id="q15"></a>

### Q15 · `managed_assets_outdated` 🟢

**Contexto:** la referencia compara el digest de los activos instalados en el harness con el del binario y para con `sync`.
**Propuesta original:** el MCP publica `rdd://assets/digest`. El harness envía ese digest en `capabilities` o `status`, y si no coincide se para con el mismo código, pero la continuación es "recargar el recurso `rdd://contract/orchestrator`" en lugar de `sync`.
**Hallazgo (2026-12-04):** el desfase solo existe si el agente sigue una copia del contrato que no salió del MCP (por ejemplo, instrucciones fijas de un plugin más viejo que el servidor). Si el contrato se lee siempre del recurso ([Q29](#q29)), la copia y el motor salen del mismo proceso. Además, el chequeo es opcional por naturaleza: el MCP no puede obligar a un cliente a mandar el digest.
**Propuesta ajustada:**

1. El digest va dentro del propio contrato (`rdd://contract/orchestrator` lo declara en su cabecera) y también en `rdd://assets/digest`, para que el agente lo copie de lo que leyó, no de memoria.
2. `status` y `start` aceptan `--contract-digest` opcional. Si no coincide: `stop` `managed_assets_outdated` con la continuación "vuelve a leer `rdd://contract/orchestrator`"; nada muta.
3. Si no se envía, la operación sigue y la respuesta marca `contract_digest: unverified`; no se bloquea a clientes que no lo implementen.
4. El MCP declara la capacidad `resources.subscribe`; si el cliente se suscribe al contrato (`resources/subscribe`), recibe `notifications/resources/updated` cuando cambia.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.

<a id="q17"></a>

### Q17 · Equivalente del *stop-hook* 🟢

**Contexto:** en la referencia, un hook `Stop`/`SessionStart` de Claude recuerda al agente cuando hay un candidato nuevo sin revisar. Un hook es configuración del harness, no del MCP.
**Propuesta original:** fuera del MCP en la v1. El harness puede llamar `assess` desde su propio hook. En P2 se evalúa una notificación MCP.
**Hallazgo (2026-12-05):** con la Ronda 3 (RDD no depende de ningún host), un hook no sirve como mecanismo del producto: cada cliente tiene el suyo o no tiene ninguno. Una notificación MCP tampoco: los clientes procesan las notificaciones por código (progreso, logs, `list_changed`) y no las ponen en el contexto del modelo, así que no "recuerdan" nada al agente. El único canal que llega al modelo en cualquier cliente es texto que el agente lee: el campo `instructions` de la respuesta a `initialize` (los clientes pueden añadirlo al prompt del sistema) y el contrato `rdd://contract/orchestrator`.
**Propuesta ajustada:**

1. El recordatorio va en el texto: `instructions` del servidor y la regla de entrada del contrato dicen "antes de dar por terminado un cambio que muta código, llama `assess`". Es la misma regla que ya tiene el contrato; no hay mecanismo nuevo.
2. `assess` es barato y de solo lectura, para que llamarlo de más no cueste.
3. El MCP no instala ni distribuye hooks. La documentación incluye una receta opcional por host (por ejemplo, un hook `Stop` de Claude Code que llama `assess`), marcada como ajena al producto.
4. RF-H3 deja de ser P2 "notificación"; se elimina del alcance porque el canal no existe.
**Alternativa descartada:** notificación MCP en P2; no llega al modelo en ningún cliente conocido.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.

<a id="q26"></a>

### Q26 · Idiomas del sobre de consentimiento 🟢

**Propuesta original:** `en` y `es`, como la referencia. Los tokens de respuesta (`granted`, `declined`) nunca se traducen.
**Hallazgo (2026-12-05):** en la referencia el agente pasa `--locale <en|es>` en `start`; sin valor usa `en` y con cualquier otro valor falla (`review_mode.go:686`). Con [Q14](#q14) el idioma pesa más: por el canal de *elicitation* el humano lee el texto que arma el servidor y nadie lo traduce; por el relé, el agente sí lo traduce. Con un error, un agente que pide `pt` se queda sin revisión.
**Propuesta ajustada:**

1. `en` y `es` en la v1, cada uno como un catálogo de textos aparte (datos, no código); sumar un idioma es agregar un catálogo.
2. `start` acepta `--locale`; sin valor, `en`.
3. Un idioma sin catálogo no falla: usa `en` y la respuesta marca `locale_fallback: true`. En el relé el agente igual traduce; en *elicitation* el humano lee inglés.
4. Los tokens de respuesta (`granted`, `declined`), los comandos y los IDs nunca se traducen.
**Alternativa descartada:** fallar con un idioma no soportado, como la referencia; bloquea la revisión por algo cosmético.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.

<a id="q29"></a>

### Q29 · Fuente de verdad del contrato del orquestador 🟡

**Contexto:** hoy el contrato vive en las instrucciones del plugin. Con O6, el MCP lo publica como recurso.
**Propuesta original:** el MCP es la fuente de verdad y el plugin lo incluye como recurso o prompt. Así contrato y motor no se desalinean. `.agents/` es solo contexto temporal.
**Hallazgo (2026-12-05):** [Q15](#q15) y [Q17](#q17) ya asumen que el contrato sale del MCP. Además, con un solo backend (`llm-api`, PRD §12) el bloque de transporte de captura es igual en todos los clientes, así que RF-H2 (renderizar el contrato por runtime) ya no tiene qué variar. Una copia del contrato dentro de un plugin es justo lo que provoca el desfase que Q15 detecta.
**Propuesta ajustada:**

1. El MCP es la única fuente: `rdd://contract/orchestrator` (con su digest en la cabecera, [Q15](#q15)), un resumen corto en `instructions` ([Q17](#q17)) y el mismo texto como prompt MCP `rdd-orchestrator` para clientes que muestran prompts.
2. Un solo contrato para todos los clientes; RF-H2 se elimina.
3. Ningún harness copia el texto: lo referencia o lo carga del recurso. Si alguno lo copia, el digest lo detecta.
4. `.agents/` es material de referencia del desarrollo (oráculo de pruebas de contrato, PRD §9 y §17); no se publica ni se carga en tiempo de ejecución.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.

<a id="q33"></a>

### Q33 · MCP App de estado 🟢

**Propuesta original:** se incluye en F4, no bloquea la v1. Se reutiliza la idea de la vista del MCP actual (fase, lentes y hallazgos).
**Hallazgo (2026-12-05):** una MCP App es una extensión que solo muestran los clientes que la soportan; con la Ronda 3 (cualquier cliente MCP), no puede ser la única forma de ver el estado. `status` ya devuelve fase, lentes y hallazgos en JSON. Además, la fila F4 del PRD (§16) mezcla cosas de la v1 y de después: el contrato como recurso ya está en F1 y RF-H3 pasó a P0 ([Q17](#q17)), pero F4 va después de F3 (v1.1). Su criterio de salida también nombra a SinergIA, y tras [Q40](#q40) el producto no depende de ese harness.
**Propuesta ajustada:**

1. La MCP App queda fuera de la v1. Es una vista opcional que lee lo mismo que `status`; nunca tiene datos o acciones propios, y los clientes sin soporte no pierden nada.
2. Se reordena §16: el contrato único, `instructions` y las recetas de hooks pasan a F1 (son P0); F4 queda solo con la MCP App.
3. El criterio de salida de F4 pasa a ser neutro: "la vista muestra el mismo estado que `status` en un cliente con soporte de MCP Apps", sin nombrar a ningún harness.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.
**Corrección (2026-12-24):** el hallazgo decía que `status` devuelve hallazgos; no es así. Verificado al construir F4: `status` devuelve fase, motivo, descripción, lentes pendientes y tipo de objetivo; los hallazgos, el riesgo y los conteos solo los devuelve `start`. Por decisión del usuario, la vista muestra solo lo que `status` devuelve y no añade campos a `status`.

## Riesgo

<a id="q35"></a>

### Q35 · Taxonomía de escalada 1–6 🟢

**Propuesta original:** se mantiene igual: datos irreversibles, seguridad, contratos consumidos, concurrencia, entrega/entorno y "ninguna prueba detectaría la regresión". El harness ya la usa.
**Hallazgo (2026-12-05):** en la referencia el motor solo valida que `--escalate-item` sea un entero de 1 a 6 (`review_assess.go:219`); el significado de cada número vive únicamente en el texto del harness. Con [Q29](#q29) el contrato sale solo del MCP, así que la lista debe publicarse ahí; si no, el número no significa nada para quien lee la autoridad.
**Propuesta ajustada:**

1. Se mantienen los seis ítems y su orden.
2. El MCP los publica como enumeración en `rdd://schemas/` y en el contrato, con un ID estable por ítem: `irreversible_data`, `security`, `consumed_contract`, `concurrency`, `delivery_environment`, `untested_regression`.
3. `--escalate-item` acepta el número o el ID; la autoridad y las salidas guardan los dos, y el contexto de las lentes incluye la etiqueta.
4. Agregar un ítem es un cambio de contrato (nueva versión del esquema); los números existentes nunca cambian de significado.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.

<a id="q36"></a>

### Q36 · Catálogo de rutas calientes y *sinks* 🟡

**Contexto:** la referencia detecta `auth`, `security`, `webhook`, `payments` y un catálogo de *sinks* peligrosos por lenguaje.
**Pregunta:** ¿lo ampliamos para Java/Spring, Angular/TS, Scala y otros lenguajes de la organización, o empezamos con paridad exacta?
**Propuesta original:** paridad exacta en la v1 (las pruebas de paridad dependen de ello) y un catálogo extensible por configuración en la v1.1.
**Hallazgo (2026-12-05):** el catálogo de la referencia (`risk_dangerous_sink.go`) ya cubre Java/Kotlin (`.java .kt .kts`) y JS/TS (`.js .jsx .ts .tsx`), además de Go, Python, Rust, Ruby, PHP, C# y shell. Faltan Scala (`.scala`), las plantillas de Angular (`bypassSecurityTrust*`, `[innerHTML]`) y patrones de Spring Security (`csrf().disable()`, `permitAll()` amplio). Precisión (2026-12-05, a raíz de una duda del usuario): cada *sink* se filtra por la extensión exacta del archivo (`risk_dangerous_sink.go`, `dangerousSinkLine`: `path.Ext` contra la lista de la entrada), así que el soporte de Java no alcanza a `.scala` aunque Scala use las mismas APIs de la JVM; y el de TS cubre los `.ts/.tsx` de Angular o React solo para los patrones genéricos (`eval`, `new Function`, TLS), no los propios de cada framework (`bypassSecurityTrust*`, `dangerouslySetInnerHTML`, `v-html`), ni las plantillas `.html`, `.vue` o `.svelte`. Las rutas calientes (`auth`, `security`, `payments`) sí aplican a cualquier lenguaje porque miran la ruta, no el contenido. Un catálogo configurable desde el repositorio revisado abre un riesgo: el propio candidato podría quitar *sinks* para bajar su nivel.
**Propuesta ajustada:**

1. v1: paridad exacta con la referencia, pero el catálogo vive como datos versionados dentro del paquete (no como código), con una prueba por entrada.
2. v1.1: se agregan al catálogo incorporado Scala (`.scala`, reutilizando las entradas JVM de Java), los *sinks* de frameworks web (Angular, React, Vue, Svelte, incluidas sus plantillas) y Spring, cada entrada con su CWE y casos positivos y negativos.
3. Configuración solo aditiva: el usuario o el workspace pueden agregar rutas calientes y *sinks*, nunca quitar ni debilitar los incorporados. Una entrada agregada solo puede subir el nivel (I5).
4. Las entradas agregadas por el workspace se leen del worktree vivo, nunca del candidato congelado, igual que el modo (RF-M7).
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada, con la precisión sobre extensiones). Resuelta.

## Legal, marca y pruebas

<a id="q21"></a>

### Q21 · Aviso de licencia MIT 🔴

**Contexto:** el material de origen es MIT, que exige conservar el aviso de copyright en las copias o porciones sustanciales. Portar prompts, esquemas o lógica casi textualmente probablemente cuenta como porción sustancial. Su política de marcas, en cambio, **exige** que los derivados usen otro nombre, y eso coincide con "no hacer alusión".
**Opciones:**

1. Incluir un `THIRD_PARTY_NOTICES` con el aviso MIT. Es la única mención, y es legal, no de marca.
2. Hacer una reimplementación "en sala limpia": especificar a partir del comportamiento y escribir los prompts, esquemas y textos desde cero, sin copiar.
**Propuesta:** la opción 1, a validar con el área legal. La opción 2 encarece mucho la paridad.
**Respuesta:** (2026-12-04) "Opción A" (= opción 1). Se porta la lógica, los prompts y los esquemas, y se incluye `THIRD_PARTY_NOTICES` con el aviso de copyright y el texto de la licencia MIT del origen. Es la única excepción a la regla de no nombrar el origen (PRD §15): no se usa su nombre como marca ni se sugiere que el producto es oficial, como pide su política de marcas. Pendiente: validación del área legal si el producto se distribuye fuera de la organización.

<a id="q20"></a>

### Q20 · Lista de términos prohibidos 🟢

**Propuesta:**

1. **Almacenamiento:** la lista vive en el repositorio como hashes SHA-256 sin sal (`ci/banned-terms.sha256`). No busca secreto, solo que la lista no sea una mención literal; así no depende de un secreto de CI que no existiría en forks ni en local.
2. **Coincidencia:** cada archivo se normaliza (minúsculas, NFKC, sin acentos) y se divide en tokens; se compara el hash de cada token y de cada n-grama de hasta 3 tokens, separando también `-`, `_` y camelCase.
3. **Alcance:** el árbol del repositorio (incluidas las rutas), los mensajes de commit de la rama y el tarball de `npm pack` (contenido y `package.json`). Solo se excluye `THIRD_PARTY_NOTICES` (Q21).
4. **Mantenimiento:** el script `pnpm banned:add` lee el término por stdin y agrega solo su hash.
5. **Fallo:** el reporte muestra ruta, línea e índice del hash, nunca el término, para no reproducirlo en los logs de CI.
**Tradeoff aceptado:** no detecta errores tipográficos ni ofuscaciones deliberadas; el objetivo es frenar menciones accidentales.
**Respuesta:** (2026-12-05) "ok propuesta". Resuelta.

<a id="q22"></a>

### Q22 · Binario de referencia como oráculo en CI 🟡

**Contexto:** comparar salidas contra el binario original da la mejor evidencia de paridad, pero implica tener el binario en CI.
**Aclaración:** el oráculo prueba el código del MCP `rdd` en el pipeline de este repositorio. No interviene en el uso del RDD en runtime, que sigue siendo el agente ejecutando `review assess` y entrando a la revisión solo si sale `review_due`.
**Propuesta:**

1. **Disparo:** job manual (`workflow_dispatch`) y nocturno (`schedule`, cron diario). Nunca es requerido para mergear. La paridad del día a día la cubren las pruebas portadas y los fixtures de `.agents/reference/contracts/v2/`, que sí son requeridos.
2. **Binario:** la URL y el SHA-256 viven en variables secretas del pipeline. El repositorio solo tiene un script genérico `oracle:fetch` que descarga y verifica el hash. El binario nunca se distribuye ni queda en artefactos o cachés publicados.
3. **Qué se compara:** solo comportamiento determinista. Se ejecuta la misma secuencia de verbos en ambos motores con capturas de revisores fijas (fixtures). Se comparan estados, transiciones, reason codes, `next_transition` y la forma del JSON, después de un normalizador que reemplaza hashes e IDs por marcadores (`<lineage#1>`) y mapea nombres de campos y contratos.
4. **Clasificación:** cada diferencia es un bug nuestro o una divergencia aceptada. Las aceptadas van a una lista versionada con su justificación.
5. **Política:** si la organización no permite ejecutar el binario en un agente de CI interno, el oráculo corre solo en local con el mismo script.

**Respuesta:** (2026-12-05) "Ok acepto". Resuelta.

## Operación y distribución

<a id="q27"></a>

### Q27 · Observabilidad 🟢

**Propuesta:** se emiten métricas y eventos sin contenido: verbo, código de razón, duración, backend de revisor, bytes de contexto y resultado de admisión. Nunca diffs, prompts ni hallazgos en texto.
**Ajuste (2026-12-05):**

1. Se agrega el consumo del proveedor: modelo usado y tokens de entrada y salida por rol, porque desde [Q09](#q09) cada revisión cuesta en una API.
2. Se emite en formato OpenTelemetry (OTLP), el estándar abierto, para que el gateway o cualquier colector lo reciba sin adaptador propio. Sin colector configurado no se emite nada.
**Respuesta:** (2026-12-05) "ok propuesta" (ajustada). Resuelta.

<a id="q28"></a>

### Q28 · Paquete, registro y repositorio 🟡

**Preguntas:** ¿cuál es el nombre del paquete npm y el registro (público, privado o Azure Artifacts)? ¿Este repositorio (`rdd`) es el definitivo del MCP? ¿Dónde se publica: GitHub o Azure Repos, siguiendo la convención de nombres de la organización?
**Respuesta (parcial, 2026-12-05):** "De momento en GitHub privado con mi cuenta de jagoqui y luego lo migro para azure repos corporativo". Quedan abiertos el nombre del paquete, el registro y si este repositorio es el definitivo.

**Respuesta (parcial, 2026-12-05):** "ok propuesta" — paquete `@jagoqui/rdd` en GitHub Packages (npm privado) durante la fase privada; al migrar a Azure Repos pasa a un feed de Azure Artifacts con scope corporativo (solo cambian scope y URL de registro en `.npmrc`). Queda abierto si este repositorio es el definitivo.

**Respuesta (2026-12-05):** "ok propuesta" — este repositorio local es el definitivo: se publica como `jagoqui/rdd` (GitHub privado) y se migra a Azure Repos con `git push --mirror`, conservando el historial. La rama principal es `main` (se renombra `master` antes del primer commit). Resuelta.

<a id="q32"></a>

### Q32 · Retención de autoridades escaladas o abandonadas 🟢

**Propuesta:** igual que la referencia. `abandon` deja un registro terminal mínimo y descarta la evidencia; `escalated` persiste hasta una disposición del mantenedor. No hay limpieza automática en la v1.
**Detalle (2026-12-05):** todo vive en `<git-common-dir>/rdd/` (local, no versionado, se borra con el clon). Si las escaladas olvidadas ocupan espacio, en la v1.1 se evalúa un verbo de limpieza explícito; nunca automático. Coherente con [Q19](#q19).
**Respuesta:** (2026-12-05) "ok propuesta". Resuelta.
