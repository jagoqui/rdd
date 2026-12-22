# ENG audit alignment (clear every pending item after PR #35)

Objective: resolve each pending item from the post-#35 list, deciding case by case whether the standard or the code changes.
Branch: `chore/eng-audit-alignment` · Delivery: local commits, nothing pushed · Runner: `pnpm run typecheck`, `pnpm exec biome check .`, `pnpm exec eslint .`, `pnpm exec vitest run --coverage`.

## Specs

- **S1** (user, verbatim): "continua la idea es solucionar todos esos pendientes"
- **S2** (assumption): ENG divergences get a decision record in `docs/decisions/` (ENG-COMMENT-006) whichever way they go.
- **S3** (assumption, from L2 of `eng-code-alignment`): `.sinergia/` stays ignored, never committed.
- **S4** (assumption): product features F3 and F4 are separate deliverables and are not built here.

## Tasks

| ID | Specs | Route | Status | Evidence |
|---|---|---|---|---|
| T1 | S3 | inline | done | `.sinergia/` ignored, 3 temp dirs removed, README F2 line fixed |
| T2 | S2 | inline | done | standards doc, this file and 5 ADRs in `docs/decisions/` |
| T3 | S1 | inline | done | `tsconfig.test/node/e2e.json`, `.npmrc` keys, `config/vite/vitest.config.base.ts` merged by root config |
| T4 | S1 | inline | done (standard kept) | ADR-0001: 674 files would change; defaults stay |
| T5 | S1 | inline | done | `check-mocks-test-only.mjs` in `lint`, `check-packed-package.mjs` as `check:pack` |
| T6 | S1 | inline | done | `check:pack` in CI and release, tarball attested then published (ADR-0004) |
| T7 | S1, S2 | inline | done | ADR-0002/0003/0005; e2e tests moved to `e2e/` |
| T8 | S1 | inline | open | Engram mirror of `eng-code-alignment` |

## Log

- **L1** (user, verbatim, 2026-12-22): "continua la idea es solucionar todos esos pendientes"
- **L2** (decision, 2026-12-22): ENG-ARCH-003 as written lets `presentation` depend on `domain`, so the 5 `mcp-server/presentation` imports comply and need no code change. The lint rule already encodes the same table.
- **L3** (decision, 2026-12-22): `--provenance` is an npmjs.com feature; this package publishes to GitHub Packages, so the release job uses build-provenance attestation instead.
- **L4** (evidence, 2026-12-22): `typecheck` (src, test, e2e, node) ok; `eslint .` exit 0; `vitest run --coverage` 633 files, 5398 tests, 100% on all four metrics; `pnpm run check:pack` exit 0 (npx and pnpm dlx print 1.3.0).
- **L5** (decision, 2026-12-22): `ignore-workspace=true` and `strict-peer-dependencies=false` added to `.npmrc` as the standard demands. With `pnpm-workspace.yaml` present, `pnpm config get minimumReleaseAge` still reads 1440 and `install --frozen-lockfile --offline` passes, so the supply-chain settings keep applying.
