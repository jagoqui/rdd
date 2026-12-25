# RDD (`@jagoqui/rdd`)

Receipt-driven review (RDD) as an MCP server. It freezes the candidate change of a git worktree, gives it a
content-addressed identity, and runs the review lifecycle over that identity. The product definition lives in
[docs/PRD.md](docs/PRD.md); the work log of each phase lives in [odd/tasks/](odd/tasks/).

Status: phase F1 (local P0 core) is feature-complete. `rdd-mcp` is an MCP server over `stdio` that publishes the
`review` tool family (STATUS, START, consent, capture, correction, validator, burn, `assess`, `validate`,
`invalidate`, `abandon`), the orchestrator contract and the schemas as resources. See
[docs/hosts.md](docs/hosts.md) to register it in Claude Code, VS Code or Copilot. Remote access (F2) is built: Streamable HTTP, a remote workspace connector and a container image; see [Run in a container](#run-in-a-container-recommended) and [Connect to a gateway](#connect-to-a-gateway-optional).

## Requirements

- Node.js 24 or newer.
- pnpm through corepack (`corepack enable`). The exact version is pinned in `packageManager`.

## Run in a container (recommended)

`Containerfile` builds the server from source, so it needs no registry access. It works with Podman and Docker:

```sh
podman build -f Containerfile -t rdd-mcp .   # or: docker build -f Containerfile -t rdd-mcp .
```

An MCP client launches it over stdio, with the repository mounted at `/workspace` (the `:Z` suffix is for SELinux
hosts; drop it elsewhere). The image runs as the non-root `node` user, so the mounted directory must be writable by
that user:

```json
{
  "mcpServers": {
    "rdd": {
      "command": "podman",
      "args": ["run", "--rm", "-i", "-v", "/path/to/repo:/workspace:Z", "rdd-mcp"]
    }
  }
}
```

The reviewer settings (see below) go in with `-e NAME` flags. The image has no gateway, registry or network
dependency of its own.

## Run with npx (needs a token)

This is the secondary route: the registry asks every user for a token. The package is `@jagoqui/rdd` and ships a single bundled entry, `dist/rdd-mcp.js`, exposed as the `rdd-mcp`
binary. It is published to GitHub Packages (PRD RF-T3), not to npmjs.com. The repository is public, but GitHub Packages
still requires authentication to install: the scope maps to that registry in `.npmrc`, and installing needs a token
with `read:packages` in `NODE_AUTH_TOKEN`. A release is
published by the `publish` job of `.github/workflows/release-please.yml` when the release pull request is merged.
Moving to an Azure Artifacts feed later only changes the scope mapping and the registry URL. With access, it runs
with:

```sh
npx @jagoqui/rdd --help
pnpm dlx @jagoqui/rdd --workspace <repository>
```

Without registry access, try the packed tarball:

```sh
pnpm build && pnpm pack
pnpm dlx ./jagoqui-rdd-0.0.0.tgz --help
```

Streamable HTTP is the same image with other arguments (`--host`, `--port`, and `RDD_HTTP_TOKEN`, which a
non-loopback host requires). Run it with `--init` so that `SIGTERM` stops it at once. The `Host` and `Origin` guard
accepts the bind address (and the loopback names on a loopback bind), so a container that listens on `0.0.0.0` and is
published on `localhost` needs `--allowed-host` to name the hostnames its clients use, comma separated and without a
port:

```sh
docker run --rm --init -p 127.0.0.1:3000:3000 -e RDD_HTTP_TOKEN -v /path/to/repo:/workspace \
  rdd-mcp --workspace /workspace --host 0.0.0.0 --port 3000 --allowed-host localhost
```

## Allow other repositories

`--allow-root <dir>` (repeatable) names a directory whose git repositories a review may target besides the workspace:
the directory itself when it is a repository, and each repository directly below it. Symbolic links are never
followed, and a repository is always resolved again before use, so a link swapped in later cannot leave the allowed
roots. The server publishes the repositories by name, never by path, through the read-only `list-repositories`
verb (`rdd.review-repositories/v1`). Two repositories that would share a name stop the listing with
`repository_name_collision`, and a root that does not exist stops it with `root_unavailable`. Without `--allow-root`
the list is empty.

A review of one of those repositories starts with `--repository <name>` on `start` (and on the `status` that
precedes it). The server then runs the verb against that repository: its mode file governs, its review state is
written there and nothing is written to the workspace. The server keeps no state between calls, so every
continuation the provider returns (`status`, the collect inputs, the acknowledgement) carries `--repository <name>`
and must be run unchanged. The consent envelope names the repository in its headline. A name the server did not allow
stops with `repository_unknown`, and a repository that resolves outside the allowed roots with `root_escape`. A
gateway session allows no repository.

## Configure the reviewer

A review needs a reviewer backend: the server calls an LLM API itself to run the review lenses. Without a
credential, `review_capabilities` reports `reviewer_backends: llm-api, credential: missing` and `review start`
stops with `reviewer_backend_unavailable` (`reviewer_backend_not_configured`).

The server reads these variables from its own process environment:

| Variable                        | Required | Purpose                                               |
| ------------------------------- | -------- | ----------------------------------------------------- |
| `RDD_REVIEWER_API_KEY`          | yes      | Credential for the reviewer LLM API (a secret).       |
| `RDD_REVIEWER_BASE_URL`         | no       | Base URL of the provider endpoint.                    |
| `RDD_REVIEWER_MODEL`            | no       | Model used by default for the reviewers.              |
| `RDD_REVIEWER_REASONING_EFFORT` | no       | Reasoning effort passed along with the default model. |

Blank values are ignored. Pass the key through the MCP client's `env` block, never through a file in the
repository. The review workspace is the working directory the client launches the server in.

The key can also be saved once through the local connection page. The server runs the system's own command, so the
package installs nothing extra: macOS uses `security` (built in), Windows seals the key with DPAPI through the
PowerShell that ships with it, and Linux uses `secret-tool` (`libsecret-tools` on Debian and Ubuntu). When Linux has
no secret service, the key goes to an owner-only file (`~/.config/rdd-mcp/reviewer-api-key`, mode `0600`) instead. The
environment variable always takes precedence. See [docs/hosts.md](docs/hosts.md#dónde-se-guarda-la-credencial-entorno-o-llavero-del-sistema).

```sh
claude mcp add rdd-mcp -e GH_TOKEN=<token> -e RDD_REVIEWER_API_KEY=<key> -- npx -y @jagoqui/rdd
```

## Connect to a gateway (optional)

By default the server reviews the worktree it runs in. It needs no gateway, and any MCP client can use it over stdio
or HTTP. A gateway that keeps the repository on another machine can plug in a connector: a module that gives the
server a mirror of the repository, a write-back channel for the review state and a probe that says whether the
workspace is reachable. RDD defines the shape of that session, not the protocol behind it, and imports no gateway code.

The connector seam is the supported extension point. A spike against a real gateway and the wiring of its `RemoteSession` are deferred until after v1, so v1 never depends on a gateway.

Set `RDD_REMOTE_CONNECTOR` to the **absolute path** (or `file:` URL) of an ES module that exports
`createRemoteConnection({ workspace, env })`. It returns `{ remote, connector }` with the same shapes as the ports in
`src/compose-server.model.ts` (`RemoteSession`) and `src/mirror/application/ports/workspace-connector.port.ts`.

| Situation                                              | Result                                                                |
| ------------------------------------------------------ | --------------------------------------------------------------------- |
| Variable not set                                       | Local server, exactly as without this feature.                        |
| Relative path, bare name, or a URL that is not `file:` | The server does not start: a module is never resolved by name.        |
| Module missing, throws, or returns an incomplete shape | The server does not start (it never falls back to local state).       |

The module runs with the server's rights, so point it only at code you trust. On refusal, stderr carries the reason
and, for the problems RDD itself finds, what is wrong (for example `connection_invalid`: `remote.channel.acquire`);
the message of the module is never printed.

## Develop

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm test
```

| Script | What it does |
|---|---|
| `pnpm lint` | Biome (format and lint), ESLint (naming, limits, layer boundaries) and markdownlint |
| `pnpm lint:fix` | Applies the automatic fixes of the three linters |
| `pnpm typecheck` | Type-checks production code alone, then everything including tests |
| `pnpm test` | Vitest with v8 coverage; 100 % thresholds on `domain`, `application` and `infrastructure` |
| `pnpm test:related <files>` | Runs only the tests related to the given files |
| `pnpm test:mutation` | Stryker mutation testing over the `domain` layers |
| `pnpm build` | Builds the status view (`build:ui`, one HTML file) and bundles `src/main.ts` into `dist/rdd-mcp.js` with tsdown |
| `pnpm build:ui` | Builds only the optional status view (Vite, single file) |
| `pnpm bench:freeze -- --runs 1` | Measures the freeze on a copy of a reference repository and checks it against git |

## Project layout

```text
config/            tool configuration; root files only point here
  biome/           formatter, lint rules and the GritQL deep-import plugin
  eslint/          flat config and the TypeScript parser options
  tools/           local ESLint plugin that enforces hexagonal boundaries
  tsconfig/        strict base config and the production-only config
  vitest/ tsdown/ stryker/ commitlint/
scripts/           benchmark and git hook installer
src/
  main.ts          composition root: starts the MCP server over stdio
  <capability>/    screaming architecture: snapshot, server, ...
    domain/        pure rules, no I/O
    application/   use cases and ports
    infrastructure/ adapters for the ports
    presentation/  inbound adapters (CLI, MCP surface)
  shared/          kernel shared by capabilities
  testing/         fixtures and mocks, imported only by tests
```

Each unit lives in its own folder with its tests next to it in `__test__/`. Imports use Node subpath imports
(`#snapshot/domain/...`), which Node, TypeScript, Vitest and tsdown resolve natively.

## Quality gates

- `pre-commit`: lint-staged (Biome, ESLint, markdownlint), typecheck and the tests related to the staged files.
- `commit-msg`: commitlint with Conventional Commits.
- `pre-push`: the full suite with coverage and `pnpm audit --prod`.
- CI repeats install, lint, typecheck, tests, build and audit on Node 24.
- release-please turns Conventional Commits into `vX.Y.Z` tags and [CHANGELOG.md](CHANGELOG.md).

Supply chain: `pnpm-workspace.yaml` enforces engine checks, exact versions, a one-day minimum release age,
no git or tarball subdependencies, a no-downgrade trust policy and blocked dependency build scripts.
