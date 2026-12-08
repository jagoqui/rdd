# F2 · Remote and pending P0 closure

Objective: deliver PRD §16 F2 (ephemeral mirror read, write-back channel with leases, Streamable HTTP) and close the P0 requirements F1 left open, so that v1 (F0 + F1 + F2, Q16) can be declared complete.
Branch: `docs/f2-remote-feature-document` (this document), later one branch per slice · Delivery: `ask-on-risk`, chain strategy `feature-branch-chain` (cached from F0 and F1, assumption: reused) · Runner: Vitest (`pnpm test`).

## Specs

- **S1** (PRD §16 F2 row, verbatim): "Lectura del espejo efímero, canal de *write-back* (escritura atómica y leases) y entrada Streamable HTTP". Exit criterion: "E2 de punta a punta contra el espejo del gateway (spike G8)".
- **S2** (PRD §11): the mirror is read-only for RDD; RDD state lives in `<git-common-dir>/<ns>/**` on the user's machine and is read and written only through the write-back channel (`read`, `writeAtomic(path, bytes)`, `rename`, `mkdir -p`, `unlink`, recursive `rmdir`), bounded to that subtree, with `lock.acquire(path, mode: exclusive|shared, ttl)`, `renew` and `release`, and a content hash on every response. Freshness: a stale mirror yields a typed `stop` before freezing, never a freeze of an old copy. Until the gateway ships `tunnel-protocol/` (Q30), RDD uses `AuthorityStorePort` and `LockPort` with a local adapter and a fake `tunnel` adapter for tests.
- **S3** (PRD RF-T2): "Entrada Streamable HTTP, sin estado entre sesiones; el gateway la levanta `per-session`."
- **S4** (PRD RF-T8): "Una sesión del gateway sin conector activo responde `workspace_unavailable` en `capabilities` y un `stop` tipado en los verbos que mutan, sin mutar." Deferred from F1 T8c.
- **S5** (PRD RF-O1/O2, P0, open after F1): content-free metrics and events (verb, reason code, duration, reviewer backend, context bytes, admission result, model and input/output tokens per role; never diffs, prompts or finding text) emitted as OTLP; with no collector configured nothing is emitted.
- **S6** (PRD RF-T7, P0, open after F1): "Windows es obligatorio en modo local, junto con Linux y macOS: rutas, finales de línea y bloqueos con `LockFileEx` (Q24)."
- **S7** (PRD RF-T3, P0, partially open after F1): fixed-version npm package with verifiable integrity (D16); distribution `@jagoqui/rdd` on GitHub Packages (private npm) while the repository is private, later an Azure Artifacts feed; only the scope and the registry URL in `.npmrc` change.
- **S8** (assumption, not confirmed by the user): the P0 gaps in S5-S7 were established on 2026-12-08 by search only (no `opentelemetry` or `otlp` in `src/` or `package.json`; locks use exclusive file creation; CI runs only on `ubuntu-latest`; package is `rdd-mcp`, `private: true`, version `0.0.0`). T1 re-verifies them before work starts.

## Tasks

| ID | Specs | Route | Status | Evidence |
|---|---|---|---|---|
| T1 | S5-S8 | inline | pending | Re-verify the S8 findings; map the current `AuthorityStorePort`, `LockPort` and `RepositoryFs` seams that F2 reuses (Mapping trigger if it exceeds the evidence budget) |
| T2 | S6 | inline | pending | CI matrix `ubuntu`, `windows`, `macos`; Windows path and CRLF tests. Risk item 5 (CI) |
| T3 | S6 | inline | pending | Windows lock semantics on the exclusive-file lock under real Windows CI. Open decision: native `LockFileEx` needs a native addon or FFI, which conflicts with the supply-chain rules (S7 of F1); decide between a documented equivalent and a dependency. Risk items 4 and 5 |
| T4 | S5 | writer W1 (parallel with T5, disjoint surface `src/telemetry/**`) | pending | New slice `src/telemetry/`: OTLP emitter port, content-free event shapes, no-collector no-op, wiring at the verb boundary. Risk item 3 (consumed contract) only if existing envelopes change |
| T5 | S7 | inline | pending | Package name and registry decision recorded, `publishConfig`, `.npmrc`, `private` flag, release-please publish path verified. Open decision: `rdd-mcp` today against `@jagoqui/rdd` in the PRD. Risk item 5 |
| T6 | S2 | inline | pending | Ports `AuthorityStorePort` and `LockPort` confirmed or completed, local adapter, fake `tunnel` adapter with injectable latency and failures |
| T7 | S2 | writer W2 (parallel with T8, disjoint surface `src/write-back/**`) | pending | Write-back client adapter against the fake tunnel: atomic write, rename, leases with ttl and renew, hash verification on every response, subtree confinement, no symlink escape. Risk items 1 and 4 |
| T8 | S2 | writer W3 (parallel with T7, disjoint surface `src/mirror/**`) | pending | Mirror read with the existing JS git engine, freshness check and typed stale `stop`, state subtree never read from the mirror |
| T9 | S3 | inline | pending | Streamable HTTP entry, stateless between sessions, shares the composition root with stdio. Risk item 2 (new network surface) |
| T10 | S4 | inline | pending | `workspace_unavailable` in `capabilities` and typed `stop` on mutating verbs without a connector, no mutation |
| T11 | S1-S4 | inline | pending | E2 end-to-end scenarios against the simulated gateway mirror plus one HTTP smoke; the real exit criterion (spike G8) is gateway-owned and stays external |
| T12 | S1-S7 | independent verifier | pending | One verifier over the whole feature (risk items 1, 2, 4, 5), baseline recorded at launch |

Forecast: about 1800 authored changed lines (T3-T4 and T7-T9 dominate), above the 400-line heuristic, so slices follow the cached `feature-branch-chain` strategy. Dependency note: T6 before T7-T10; T2 and T3 before T11; T4 and T5 are independent of the remote path and can run first.

## Log

- **L1** (2026-12-08, user, verbatim): "revisa el PRD y propón el alcance de F2, pero.dime cuántas fases son antes para ver qué porcentaje nos falta para completar todo"
- **L2** (2026-12-08, user, verbatim): "sí, verifica primero los P0 de F1"
- **L3** (2026-12-08, user, verbatim): "crea el documento de F2 con el alcance ampliado"
- **L4** (2026-12-08, analysis, no new user requirement). PRD §16 has five phases (F0-F4); v1 is F0 + F1 + F2 (Q16), so 2 of 3 v1 phases and 2 of 5 PRD phases are done (about 67 % and 40 % by phase count; effort-weighted progress is not measured). Search found RF-O (OTLP) absent, RF-T7 not covered by CI or tests, RF-T3 only partly met, which is why those are folded into F2 as S5-S7. The gateway-owned `tunnel-protocol/` (Q30) and the G8 pending items (chunked packfile upload, `.gitignore` in the mirror) bound what F2 can close inside this repository.
  - Open decisions for the user, not yet asked: T3 (LockFileEx against a documented equivalent) and T5 (package name `rdd-mcp` against `@jagoqui/rdd`).
  - Next: T1.
