# ENG code alignment (switch ban, ++ ban, ignore .sinergia)

Objective: align the code with ENG-CODE-006/008 and keep the untracked `.sinergia/` agency out of every linter.
Branch: `chore/eng-switch-ban-and-ignore-sinergia` · Delivery: local commits only, nothing pushed · Runner: `pnpm exec vitest run`, `pnpm run typecheck`, `pnpm exec biome check .`, `pnpm exec eslint src config scripts`.

## Specs

- **S1** (user, verbatim): "Sí, prepara el cambio del lado del código e ignora la carpeta .sinergia"
- **S2** (assumption, from the audit): add an ESLint rule that bans `switch` (ENG-CODE-006) and `++`/`--` (ENG-CODE-008), then refactor every existing `switch` to a literal lookup table or strategy map.
- **S3** (assumption): `.sinergia/` is ignored by ESLint, Biome and markdownlint so `eslint .` stops crashing on the template config.
- **S4** (assumption): behavior is unchanged; coverage stays at 100% and the existing tests stay green.

## Tasks

| ID | Specs | Route | Status | Evidence |
|---|---|---|---|---|
| T1 | S1, S3 | inline | done | ignore `.sinergia/` in ESLint, Biome, markdownlint |
| T2 | S2 | inline | done | RED observed (2 failing config tests), then GREEN; `eslint .` exit 0 |
| T3 | S2, S4 | inline | done | refactor 19 `switch` sites (`kind` unions via a typed helper, string switches via record lookups) |
| T4 | S2 | inline | done | replace 3 `tick++` in tests |

## Log

- **L1** (user, verbatim, 2026-12-22): "Sí, prepara el cambio del lado del código e ignora la carpeta .sinergia"
- **L2** (evidence, 2026-12-22): `pnpm run typecheck` ok; `eslint . --max-warnings 0 --report-unused-disable-directives` exit 0; `biome check .` 0 errors (8 pre-existing `useLiteralKeys` infos); markdownlint 0 issues; `vitest run --coverage` exit 0 (100% thresholds).
- **L3** (decision, 2026-12-22): `matchBy`/`matchKind` in `src/shared/domain/match-kind/` keeps TypeScript exhaustiveness. It holds the only `as` in the codebase (one `eslint-disable-next-line` with reason) because TS cannot correlate a union discriminant with its handler. Three `review-capture` files get a Biome naming exception because the handler keys are the snake_case variant names.
