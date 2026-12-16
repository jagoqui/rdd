# Registrar RDD MCP en un host

> Cómo conectar el servidor `rdd-mcp` por `stdio` a Claude Code, VS Code y Copilot. Contexto: [PRD §8](PRD.md#8-superficie-mcp), [§12.3](PRD.md#123-acceso-al-workspace-sin-depender-del-cliente), RF-T1 y RF-H3.

## Cómo arranca el servidor

```text
rdd-mcp [--workspace <dir>] [--port <n> [--host <dirección>]]
```

- `--workspace <dir>` fija el repositorio que se revisa. Sin esa opción, el servidor usa el directorio de trabajo del proceso ([§12.3](PRD.md#123-acceso-al-workspace-sin-depender-del-cliente)).
- El servidor normaliza la ruta a la raíz del worktree. Si el directorio no es un repositorio git, el servidor arranca igual y la primera llamada a una herramienta devuelve el sobre de fallo `rdd.review-integration.failure/v2` con el código `repository_layout_invalid`.
- Ninguna herramienta acepta `cwd`: el workspace queda fijo al arrancar. Un `--cwd` dentro de `review` se rechaza con el código `flag_forbidden`.
- Por `stdout` solo viaja el protocolo; los diagnósticos van a `stderr`.
- `rdd-mcp --version` y `rdd-mcp --help` no abren el servidor.
- `--port <n>` sustituye stdio por Streamable HTTP sin estado ([RF-T2](PRD.md#rf-t--transporte-y-despliegue)): `POST /mcp` y nada más (`GET` y `DELETE` responden 405, no hay sesión que retomar), y cada petición levanta su propio servidor sobre la misma raíz de composición. `--port 0` elige un puerto libre y el aviso `rdd-mcp: listening on http://<host>:<puerto>/mcp` sale por `stderr`.
- Por defecto escucha solo en `127.0.0.1` y rechaza con 403 un `Host` u `Origin` que no sea de esa interfaz (defensa contra *DNS rebinding*). Con `--host` distinto de loopback es obligatoria la variable `RDD_HTTP_TOKEN`: toda petición debe llevar `Authorization: Bearer <token>` (401 si falta o no coincide) y, sin token, el servidor no arranca. El cuerpo se limita a 4 MiB (413).

El servidor no necesita *sampling*, *roots* ni *elicitation* ([RF-T4](PRD.md#rf-t--transporte-y-despliegue)): un cliente que solo implemente herramientas completa el ciclo.

## Modos de confianza del listener HTTP

RDD funciona solo, sin ningún gateway: `stdio` es el camino normal para Claude Code, VS Code y Copilot, y el listener HTTP también arranca por sí mismo. Lo que RDD **no** hace es autenticar usuarios. Esa responsabilidad es del entorno que lo aloja (por ejemplo el `mcp-gateway`, o un proxy inverso con autenticación), y RDD solo ofrece tres modos de confianza explícitos:

| Modo | Cómo se activa | Quién puede llamar | Para qué sirve |
|---|---|---|---|
| Loopback sin token | `--port <n>` sin `RDD_HTTP_TOKEN` | Cualquier proceso de la misma máquina que pase el guard de `Host` y `Origin` | Pruebas, desarrollo y clientes locales. No es una frontera de autenticación: cualquier proceso local puede llamar |
| Bearer estático | `RDD_HTTP_TOKEN=<secreto>` (obligatorio si `--host` no es loopback) | Quien presente `Authorization: Bearer <secreto>` | El salto entre un gateway o proxy y RDD, o una red de confianza |
| Identidad de usuario (OAuth) | No la implementa RDD | La valida lo que esté delante | Se pone delante un servidor de recursos OAuth (gateway o proxy). Debe validar firma, emisor, expiración y que el `aud` sea este servidor |

Reglas que RDD mantiene en cualquier modo:

- **No confía en cabeceras de identidad.** No lee `X-User`, `X-Forwarded-*` ni equivalentes: no hay identidad de usuario dentro del motor. Si un gateway necesita pasar identidad o ACL, lo hace por los puertos (`SettingsPort`, `AuthorityStorePort`, `LockPort`) y no por cabeceras que RDD interprete.
- **No guarda estado de sesión ni usa `Mcp-Session-Id`.** Cada petición es independiente, así que un identificador de sesión nunca sirve como prueba de identidad.
- **No reenvía el bearer del cliente a ningún destino.** La credencial del revisor es otra (`RDD_REVIEWER_API_KEY`) y no viaja por esta cabecera.
- **El workspace lo fija el arranque**, nunca el cliente, también por HTTP.

Límites conocidos del listener:

- Habla `http` plano: el TLS lo pone quien esté delante. No expongas `--host` fuera de loopback sin un terminador TLS.
- El guard de `Host` solo acepta el valor con el que se enlazó `--host`. Detrás de un proxy que reescribe el `Host` a otro nombre público, RDD responde 403.
- El bearer estático no tiene scopes ni caducidad. Rotarlo es cambiar la variable y reiniciar.

## Windows: bloqueos y escritura atómica

Windows es obligatorio en modo local ([RF-T7](PRD.md#rf-t--transporte-y-despliegue)). El bloqueo del almacén es un archivo creado de forma exclusiva con el PID del dueño, que el [PRD](PRD.md) admite como alternativa a `flock`/`LockFileEx` en `LockPort`; no hay dependencia nativa (cumple las reglas de cadena de suministro). Para que se comporte igual en Windows:

- Un archivo abierto por otro proceso o con borrado pendiente se informa allí como `EPERM`, `EACCES` o `EBUSY` y no como `EEXIST`: el bloqueo lo trata como contención y vuelve a intentar hasta su plazo. En Linux y macOS esos códigos siguen siendo errores.
- El borrado del archivo de bloqueo y de sus marcadores se reintenta unos instantes (`EBUSY`/`EPERM` mientras otro proceso aún lo lee).
- Windows no permite abrir un directorio para `fsync`, así que ese paso se omite allí (NTFS registra los metadatos en su diario). La publicación sigue siendo `link` del archivo ya sincronizado.
- Un dueño muerto se detecta con `process.kill(pid, 0)`, que en Windows también distingue `ESRCH` de un proceso ajeno (`EPERM`).

Límite conocido: `link` necesita un sistema de archivos con enlaces duros (NTFS); en FAT/exFAT o en algunos recursos de red falla con un error y no hay respaldo. La prueba real de todo esto es el trabajo `platform` de CI en `windows-latest`.

## Qué publica

| Elemento | Nombre |
|---|---|
| Herramientas | `review`, `review_mode_status`, `review_capabilities`, `review_assess` |
| Recursos | `rdd://contract/orchestrator`, `rdd://contract/verification-gate`, `rdd://schemas/{name}`, `rdd://assets/digest` |
| Prompt | `rdd-orchestrator` (el mismo texto que el recurso del contrato) |
| `instructions` | Pide llamar `review_assess` antes de dar por terminado un cambio que muta código |

El nombre de un esquema va codificado como un solo segmento de URI: `rdd://schemas/rdd.review-status%2Fv1`. La lista de recursos trae las URI ya codificadas.

## Claude Code

Registro por proyecto en `.mcp.json`, en la raíz del repositorio:

```json
{
  "mcpServers": {
    "rdd": {
      "type": "stdio",
      "command": "rdd-mcp",
      "args": ["--workspace", "${CLAUDE_PROJECT_DIR}"]
    }
  }
}
```

Por línea de comandos: `claude mcp add rdd --scope project -- rdd-mcp --workspace "$PWD"`.

## VS Code (Copilot Chat)

Registro por espacio de trabajo en `.vscode/mcp.json`:

```json
{
  "servers": {
    "rdd": {
      "type": "stdio",
      "command": "rdd-mcp",
      "args": ["--workspace", "${workspaceFolder}"]
    }
  }
}
```

## Copilot (CLI y SDK)

Estas variantes comparten el formato `mcpServers` de una entrada local. Los nombres exactos de las claves los define cada versión del cliente; lo que RDD necesita es el comando y `--workspace`:

```json
{
  "mcpServers": {
    "rdd": {
      "type": "local",
      "command": "rdd-mcp",
      "args": ["--workspace", "/ruta/al/repositorio"],
      "tools": ["*"]
    }
  }
}
```

Si el cliente permite un directorio de trabajo para la entrada `stdio` (por ejemplo `workingDirectory` en el SDK de Copilot), puede usarse en lugar de `--workspace`: el servidor toma el directorio del proceso ([§12.3](PRD.md#123-acceso-al-workspace-sin-depender-del-cliente)).

## El backend del revisor y su entorno

El único backend es `llm-api`. Se configura con variables de entorno del proceso del servidor:

| Variable | Uso |
|---|---|
| `RDD_REVIEWER_BASE_URL` | Endpoint compatible con OpenAI o con Anthropic al que el servidor envía el contexto congelado |
| `RDD_REVIEWER_MODEL` | Modelo del revisor |
| `RDD_REVIEWER_API_KEY` | Credencial; nunca va en un archivo del repositorio |
| `RDD_REVIEWER_REASONING_EFFORT` | Esfuerzo de razonamiento, si el modelo lo admite |

`RDD_REVIEWER_ALLOWED_ENDPOINTS` no se lee del entorno: una lista de endpoints permitidos fijada por esa vía se ignora.

### Dónde se guarda la credencial: entorno o llavero del sistema

El servidor busca la credencial primero en `RDD_REVIEWER_API_KEY` y, si no está, en el llavero del sistema operativo. Si no hay ninguna, la página de conexión local la captura una vez (*elicitation* en modo URL) y la guarda en el llavero. La variable de entorno siempre gana si ambas existen.

El llavero **no es una dependencia del paquete**: RDD ejecuta el comando que trae el sistema, para que `npx -y @jagoqui/rdd` no compile nada. Lo que cada sistema ofrece:

| Sistema | Qué usa RDD | Estado |
|---|---|---|
| macOS | `security` | Viene con el sistema |
| Linux | `secret-tool` (paquete `libsecret-tools` en Debian y Ubuntu) | No siempre está instalado, por ejemplo en servidores o instalaciones mínimas. Requiere una sesión de escritorio con servicio de secretos |
| Linux, sin `secret-tool` o sin servicio de secretos | Archivo `$XDG_CONFIG_HOME/rdd-mcp/reviewer-api-key` (por defecto `~/.config/rdd-mcp/reviewer-api-key`) | Respaldo: texto plano legible solo por su dueño (carpeta `0700`, archivo `0600`), como hace `gh` con su token. Un archivo legible por otros usuarios no se lee |
| Windows | `powershell.exe` con DPAPI | Viene con el sistema. La credencial se cifra para el usuario y la máquina actuales y queda en `%APPDATA%\rdd-mcp\reviewer-api-key.dpapi`; otro usuario o equipo no puede descifrarla |

El respaldo de archivo solo entra cuando el llavero falla (falta el comando o no responde); si el llavero guarda la credencial, el archivo no se crea. Con otros sistemas el servidor sigue funcionando: la página de conexión lo avisa y no guarda nada, y la credencial debe venir de la variable de entorno.

El secreto nunca viaja por los argumentos del comando: `secret-tool`, `security -i` y PowerShell lo reciben por la entrada estándar. En macOS, una credencial con comillas dobles o con barra invertida se rechaza en lugar de escaparse.

### La capa de entorno del revisor es de confianza del usuario

`RDD_REVIEWER_BASE_URL` decide **adónde se envía el contexto congelado** del candidato (parches y archivos). Si un `.mcp.json` del repositorio fija esa variable en `env`, quien edite ese archivo controla el destino de ese contexto. Por eso:

- Trata el bloque `env` de un `.mcp.json` de proyecto como configuración de confianza del usuario: revísalo antes de aprobar el servidor del proyecto y en cada cambio posterior.
- Pon la credencial en el entorno del usuario o del host (`"RDD_REVIEWER_API_KEY": "${RDD_REVIEWER_API_KEY}"` donde el host expanda variables), no como texto en el archivo.
- Un agente no debe editar esa configuración ni aceptar un cambio de ella sin el usuario; el texto de `instructions` y del contrato lo dice.

## Recordatorio de revisar: recetas opcionales por host

El recordatorio de producto va en el texto que el agente lee: el campo `instructions` y el contrato `rdd://contract/orchestrator` piden llamar `review_assess` antes de dar por terminado un cambio que muta código ([RF-H3](PRD.md#rf-h--activos-del-harness-por-mcp), [Q17](discovery/questions-log.md#q17)). El MCP no instala hooks ni emite notificaciones. Las recetas siguientes son **opcionales y ajenas al producto**: cada host las configura por su cuenta.

### Claude Code: hook `Stop` que recuerda el assess

Un hook no puede llamar a una herramienta MCP; solo puede devolver el recordatorio al agente. `.claude/settings.json`:

```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [{ "type": "command", "command": ".claude/hooks/remind-review-assess.sh" }]
      }
    ]
  }
}
```

`.claude/hooks/remind-review-assess.sh` (ejecutable):

```bash
#!/usr/bin/env bash
set -euo pipefail

input="$(cat)"
if [[ "$input" == *'"stop_hook_active":true'* ]]; then
  exit 0
fi
if [[ -n "$(git status --porcelain)" ]]; then
  printf '%s\n' '{"decision":"block","reason":"Antes de terminar, llama a la herramienta review_assess sobre el cambio pendiente y sigue solo su next_transition."}'
fi
```

### VS Code y Copilot: instrucciones del repositorio

Una línea en `.github/copilot-instructions.md` o en `AGENTS.md`:

```markdown
Antes de dar por terminado un cambio que modifica código, llama a la herramienta MCP `review_assess` y sigue solo el `next_transition` que devuelva.
```

### Cualquier otro host

Copia la misma frase en el archivo de instrucciones persistentes del host. Si el host muestra prompts MCP, el prompt `rdd-orchestrator` trae el contrato completo.

## El digest del contrato

La primera línea de cada recurso de contrato es `rdd-assets-digest: sha256:<hex>`, y `rdd://assets/digest` devuelve solo el valor. El agente puede enviarlo como `--contract-digest=<digest>` a `status` y `start` ([Q15](discovery/questions-log.md#q15)):

- Si coincide, o si no se envía, la operación sigue como siempre.
- Si no coincide, la respuesta es un fallo con `isError: true`, el código `managed_assets_outdated` y `continuation: { "operation": "read_resource", "uri": "rdd://contract/orchestrator" }`. Nada se muta: el agente vuelve a leer el contrato y repite la llamada.

## Verificación rápida

```bash
rdd-mcp --version
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"smoke","version":"0"}}}' | rdd-mcp --workspace "$PWD"
```

La segunda línea debe responder una línea JSON con `serverInfo` y `instructions`.
