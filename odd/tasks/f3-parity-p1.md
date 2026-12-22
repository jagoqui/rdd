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
- **S7** (assumption, not confirmed by the user): scope is exactly the six items of S1; LFS native, extended sinks catalog and the `asked.json` latch listed as v1.1 in PRD §16 are not part of F3.

## Tasks

Order from the read-only map (L2). Risk: H = names a high-risk item, so independent verifier (and own commit).

| ID | Specs | Unit | Risk | Route | Status | Evidence |
|---|---|---|---|---|---|---|
| T1 | S3 | `inspect-authority` (read-only, no lock) | low | inline | pending | |
| T2 | S5 | `forecast` in STATUS (additive wire field, schema and contract digest) | item 3 (additive) | inline | pending | |
| T3 | S2, S6 | Projection foundation (`projection` in target/identity, absent == workspace) + `staged` freeze; drops C5 | H: items 1, 3 | inline | pending | |
| T4 | S2 | `--workspace-overlay` (base-ref plus worktree overlay) | medium: items 1, 3 | inline | pending | |
| T5 | S2 | Untracked: inventory, `--untracked-scope`, `--intended-untracked`, `intended_untracked_selection_required` | H: items 2, 3 | inline | pending | |
| T6 | S3 | `reclaim` (quarantine incomplete store, maintenance lock) | H: items 1, 2, 4 | inline | pending | |
| T7 | S3 | `reopen-results` (re-admission against frozen context) | medium: items 1, 3 | inline | pending | |
| T8 | S3, S6 | `repair` (plan digest, inventory revision, dispositions); drops C2 | H: items 1, 2, 3 | inline | pending | |
| T9 | S3 | `recover` (successor lineage plus authorization; needs T3-T5) | H: items 1, 2 | inline | pending | |
| T10 | S4 | Cross-repository by name (`--allow-root`, published list, consent names B, root bound to lineage) | H: items 1, 2, 3 | inline | pending | |

Route declaration: all inline. No Writer trigger holds yet (units are sequential and share `command-verb.constants.ts`, capabilities and state files); revisit T6/T7 vs T3-T5 for parallel writers with disjoint surfaces when reached.

## Log

- **L1** (2026-12-22, user, verbatim): "Continuemos con f3"
- **L2** (2026-12-22, evidence, no new user requirement). Read-only map of the seams (explorer, 18 tool uses). Key facts: no fixtures exist for staged/overlay/untracked/forecast/recover/repair beyond capabilities/start/status shapes, so behavior comes from the Go reference sources and schemas under `.agents/reference/contracts/v2` and `assets/gentle-ai/internal/reviewtransaction/`. Seams: freeze in `src/snapshot/application/freeze-current-changes/`; stored target `src/review-state/domain/review-state/` (`rdd.review-state/v2`, no projection field); verbs in `src/review-command/domain/command-verb/command-verb.constants.ts` (the five verbs sit in `UNSUPPORTED_VERBS`); capabilities in `src/review-capabilities/domain/capabilities-wire/` (`PROJECTIONS = ['workspace']`, `OPERATIONS` without repair); handler pattern `src/compose-verb-handlers-core-authority.ts` (abandon/invalidate). Coupling: projection foundation first; `inspect-authority` underpins repair/reclaim; cross-repo last because every handler resolves its root from the lineage afterwards.
