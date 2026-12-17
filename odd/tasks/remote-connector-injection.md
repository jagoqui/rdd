# remote-connector-injection

Objective: let `main.ts` receive a remote session (mirror, write-back channel, gateway, connector) from an optional module, so RDD runs unchanged without a gateway and with one, with no import of any gateway code. Branch `feat/remote-connector-injection` (from `main`). Delivery: `ask-on-risk`, forecast about 350 authored lines. Runner: `pnpm test` (vitest), `pnpm typecheck`, `pnpm lint`.

## Specs

- **S1** (user): "quiero que el RDD se puede usar sin el mcp gateway y con mcp gateway sin problmea no deberia de tener esa depedencia". Without the configuration nothing changes: stdio and HTTP behave exactly as before, with no connector and no `RemoteSession`.
- **S2** (user): "este mcp tambien deberia de funcionar para cualquier cliente que soporte el estandar mcp, como claude, copilot u otros". The transports stay standard MCP (stdio, Streamable HTTP); nothing in the injection is gateway-specific.
- **S3** (accepted proposal, L3): `main.ts` loads an optional module named by `RDD_REMOTE_CONNECTOR`. The module exports `createRemoteConnection(context)` returning `{ remote: RemoteSession, connector: WorkspaceConnector }`; both enter through the existing seams `ServerFacts.remote` and `ServerFacts.connector`. RDD defines the contract (the ports), not the wire protocol (Q30 stays gateway-owned).
- **S4** (assumption, security): the reference must be an absolute path or a `file:` URL; a bare specifier, a relative path or any other scheme is refused, so a module is never resolved from the workspace or from `node_modules` by name.
- **S5** (assumption, fail closed): when `RDD_REMOTE_CONNECTOR` is set and the module cannot be loaded, lacks the export, throws, or returns an object of the wrong shape, the server does not start (exit code 1, one line on stderr). It never falls back to local state, which would write state where the caller expects a remote one.
- **S6** (assumption): one connection per process, created once at startup and shared by both transports; the factory receives `{ workspace, env }`.
- **S7** (not in this feature): a published contract test suite for adapters, and the wire protocol, stay out; both need a packaging or gateway decision.

## Tasks

| ID | Specs | Route | Status | Evidence |
|----|-------|-------|--------|----------|
| T1 | S3, S4 | inline | done | RED observed (module not found), GREEN 20 tests; `parseConnectorReference` |
| T2 | S3, S5 | inline | done | RED observed, GREEN; `loadRemoteConnection`, `findInvalidMember`, `isRemoteConnection` |
| T3 | S3, S4 | inline | done | `createDynamicImportConnectorLoader`, 4 tests with a real ESM file; RED not observed (test and adapter written in one step) |
| T4 | S1, S5, S6 | inline | done | `main.ts` wiring, `formatConnectorRefusal`, README, help text; observed run of the built binary (L6) |

## Log

- **L1** (2026-12-17, user, verbatim): "es que este mcp tambien deberia de funcionar para cualquier cliente que soporte el estandar mcp, como claude, copilot u otros, el mcp gateway ya es una capa extra que yo tengo para mis sistema de agentes, lo otro es que este RDD debe fuciona de forma local y de forma remota o por medio de una imagen de Podman/Docker"
- **L2** (2026-12-17, user, verbatim): "quiero que el RDD se puede usar sin el mcp gateway y con mcp gateway sin problmea no deberia de tener esa depedencia"
- **L3** (2026-12-17, user): asked to explain the connector injection, then "en una rama nueva". The explanation given (optional module by configuration, contract not protocol, contract suite) is the accepted scope; the suite is split out as S7.
- **L4** (2026-12-17, analysis): `createReviewServer` already takes `ServerFacts.remote` and `ServerFacts.connector` (`src/compose-server.model.ts`) and the HTTP listener builds one server per request (`createServer: () => McpServer`), so a connection created once at startup fits both transports without changing either. Mirror to Engram: pending.
- **L5** (2026-12-17, design): the shape check lives in `application/` (the domain cannot import ports) and the two ports that belong to `mirror` (`MirrorGateway`, `WorkspaceConnector`) are declared again in `application/ports/connector-probes.port.ts`, because capabilities do not import each other. `main.ts` assigns the result to `ServerFacts`, so `tsc` fails if they drift. `runCli` hides error text on purpose, so the refusal line (`formatConnectorRefusal`) prints the reason, and the detail only when RDD found it; the message of a module that fails to load or throws is never printed. RED was not observed for T3 nor for `formatConnectorRefusal`.
- **L6** (2026-12-17, evidence, built `dist/rdd-mcp.js`, scratch dir outside the repo, since removed): no variable: stdio handshake, `capabilities` answered by the local handler, probe never called. Valid connector by path and by `file://`: probe called, `capabilities` answered `workspace_unavailable` from the guard (the fake probe returned false). Relative path: `rdd-mcp: remote connector refused (not_absolute): connector.mjs`, then `the server failed to start`. Incomplete shape: `(connection_invalid): remote.mirror`. Factory throwing `token=SECRET123`: stderr shows `(factory_failed)` only. Not observed: HTTP transport with a connector (covered by the shared composition, no test), a real gateway (G8 stays open).
- **L7** (2026-12-17, next): S7 (contract suite for adapters), the HTTP allowed-hosts option and the SIGTERM handler are separate deliveries. Mirror to Engram: refresh at close.
