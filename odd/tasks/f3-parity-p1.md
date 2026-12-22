# F3 · Parity P1 (v1.1)

Objective: deliver PRD §16 F3 so that the P1 parity matrix is complete: `staged`, overlay, untracked files, `recover`/`repair`/`reopen-results`/`reclaim`/`inspect-authority`, cross-repository review and `forecast`.
Branch: `docs/f3-parity-p1-feature-document` (this document), later one branch per slice · Delivery: `ask-on-risk`, chain strategy `feature-branch-chain` (cached from F0-F2; assumption: reused) · Runner: Vitest (`pnpm test`).

## Specs

- **S1** (PRD §16 F3 row, verbatim): "`staged`, overlay, no rastreados, `recover`/`repair`/`reopen`, repositorio cruzado y `forecast`". Exit criterion: "Matriz de paridad completa".
- **S2** (PRD RF-S5, P1): "Proyección `staged`, `--workspace-overlay`, `--untracked-scope exclude|select`, `--intended-untracked` y el inventario esperado."
- **S3** (PRD RF-X3, P1): "`recover` (linaje sucesor + autorización), `repair`, `reopen-results`, `reclaim` e `inspect-authority`."
- **S4** (PRD E3, Q12/Q18): cross-repository review chosen by name from a list the server publishes; local `--allow-root <dir>` repeatable; B stays cycle root until burn; the consent envelope names B.
- **S5** (PRD RF-S4): STATUS "más `forecast` opcional"; informative only, routing uses `next_transition`.
- **S6** (PRD Annex C): flipping a capability (C2 `review.repair`, C5 `staged` projection) happens in the same slice as its feature, updating the allowed-differences JSON and the PRD.
- **S8** (user, 2026-12-22, verbatim): "Quiero que sigamos solo con el MCP pero con la posiblidad de tener el Claude plugin para pruebas y de hecho debe tener soporte para vscode, copilot cli ( namespaces extensión), Claude, Claude cli, agy, agy cli." Earlier same turn (verbatim): "quiero que esté MCP sea lo más plug & play posible junto con sus propmts de sistema (skills,.subagentes, instrucciones globales hooks entre otros) que al final el cliente que use esté MCP que estamos haciendo de RDD al final solo necesite de una skill instruccion global o similar para que se puede agregar fácil a un sistema Agéntico o incluso quitar o activar o desactivar de forma muy fácil."
- **S7** (assumption, not confirmed by the user): scope is exactly the six items of S1; LFS native, extended sinks catalog and the `asked.json` latch listed as v1.1 in PRD §16 are not part of F3.

## Tasks

Order from the read-only map (L2). Risk: H = names a high-risk item, so independent verifier (and own commit).

| ID | Specs | Unit | Risk | Route | Status | Evidence |
|---|---|---|---|---|---|---|
| T1 | S3 | `inspect-authority` (read-only, no lock) | low | inline | done | Risk: item 3, additive (see L5) |
| T2 | S5 | `forecast` in STATUS (additive wire field, schema and contract digest) | item 3 (additive) | inline | pending | |
| T3 | S2, S6 | Projection foundation (`projection` in target/identity, absent == workspace) + `staged` freeze; drops C5 | H: items 1, 3 | inline | pending | |
| T4 | S2 | `--workspace-overlay` (base-ref plus worktree overlay) | medium: items 1, 3 | inline | pending | |
| T5 | S2 | Untracked: inventory, `--untracked-scope`, `--intended-untracked`, `intended_untracked_selection_required` | H: items 2, 3 | inline | pending | |
| T6 | S3 | `reclaim` (quarantine incomplete store, maintenance lock) | H: items 1, 2, 4 | inline | pending | |
| T7 | S3 | `reopen-results` (re-admission against frozen context) | medium: items 1, 3 | inline | pending | |
| T8 | S3, S6 | `repair` (plan digest, inventory revision, dispositions); drops C2 | H: items 1, 2, 3 | inline | pending | |
| T9 | S3 | `recover` (successor lineage plus authorization; needs T3-T5) | H: items 1, 2 | inline | pending | |
| T10 | S4 | Cross-repository by name (`--allow-root`, published list, consent names B, root bound to lineage) | H: items 1, 2, 3 | inline | pending | |
| T11 | S8 | Plug & play client packaging: MCP is the product; optional Claude Code plugin for testing only; documented setup for VS Code, Copilot CLI (namespaced extension), Claude (Desktop), Claude CLI, agy and agy CLI; single instruction snippet pointing to `rdd://contract/orchestrator`; on/off via `mode enable` or `mode disable` | medium: item 3 (docs/config only, no contract change) | inline, after research of agy | pending (design agreed, host facts for agy unverified) | |

Route declaration: all inline. No Writer trigger holds yet (units are sequential and share `command-verb.constants.ts`, capabilities and state files); revisit T6/T7 vs T3-T5 for parallel writers with disjoint surfaces when reached.

## Log

- **L1** (2026-12-22, user, verbatim): "Continuemos con f3"
- **L2** (2026-12-22, evidence, no new user requirement). Read-only map of the seams (explorer, 18 tool uses). Key facts: no fixtures exist for staged/overlay/untracked/forecast/recover/repair beyond capabilities/start/status shapes, so behavior comes from the Go reference sources and schemas under `.agents/reference/contracts/v2` and `assets/gentle-ai/internal/reviewtransaction/`. Seams: freeze in `src/snapshot/application/freeze-current-changes/`; stored target `src/review-state/domain/review-state/` (`rdd.review-state/v2`, no projection field); verbs in `src/review-command/domain/command-verb/command-verb.constants.ts` (the five verbs sit in `UNSUPPORTED_VERBS`); capabilities in `src/review-capabilities/domain/capabilities-wire/` (`PROJECTIONS = ['workspace']`, `OPERATIONS` without repair); handler pattern `src/compose-verb-handlers-core-authority.ts` (abandon/invalidate). Coupling: projection foundation first; `inspect-authority` underpins repair/reclaim; cross-repo last because every handler resolves its root from the lineage afterwards.
- **L3** (2026-12-22, user, verbatim in S8; evidence). (a) Upstream `gentle-ai` clone updated d64b1c1 to 3b77294 (94 commits); only two prompt changes were ported to `.agents/` (ledger contract step 1 uses `next_transition.command`; refuter decides from supplied evidence when it holds no tools). Engine changes worth porting later: ASSESS escalation preserved through STATUS/START (#6517), spaced and ranged finding citations in admission (#6451, #6469, #6444), START refuses a candidate with an oversized single patch (#6464), committed-only lineage ignores untracked-inventory drift (f978abde, touches T5), Windows store-write retry, SMB/UNC kill switch, configured default branch bootstrap. (b) Decision: MCP stays the product; the Claude plugin is only a testing aid. `docs/hosts.md` already covers Claude Code, VS Code and Copilot (CLI and SDK); missing: Claude Desktop, agy, agy CLI and the plugin.
- **L4** (2026-12-22, evidence from web search, official page not yet read in full). `agy` (Antigravity CLI), the Antigravity IDE and 2.0 share one global MCP file `~/.gemini/config/mcp_config.json`; a workspace file `<workspace>/.agents/mcp_config.json` applies per project and is blocked in Restricted Mode until the folder is trusted. Entries sit under `mcpServers` (`command` for local, `serverUrl` for remote, optional `headers`, `disabled`). `agy mcp add|list|enable|disable|remove` manages the global file and `/mcp` inside `agy` toggles servers. Caveat (one community post, unverified): `env` values may not be applied, so check how the `rdd-mcp` API-key settings reach the server under `agy`. Sources: <https://antigravity.google/docs/ide-mcp>, <https://www.antigravity.google/docs/cli/mcp>, <https://dev.to/gde/configuring-mcp-servers-and-skills-for-antigravity-cli-and-ide-2bh0>
- **L5** (2026-12-22, evidence). T1 done on `feat/f3-inspect-authority`: verb `inspect-authority` (no flags, no lock, not mode-gated), published schema `rdd.review-authority-inspection/v1`, and `review.inspect-authority` added to the failure operation enum. Scope decision: the reference reports recovery edges, forks, cycles and sanctioned exits from a compact-recovery model that this store does not have until T9 (`recover`) creates successor lineages. Until then `edges` and `sanctioned_exits` are always empty and `valid` stays true; only entry diagnostics (missing, unreadable, malformed, unexpected root entry) are real. T9 must extend the inspector with edges and exits. The `outdated_compact_state` problem is not emitted: no retired identity formula exists here. Capabilities stay unchanged (`review.repair` is advertised with T8).
