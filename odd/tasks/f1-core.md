# F1 · P0 core (local)

Objective: deliver PRD §16 F1 on top of the engineering foundation of PRD §7.1, starting by migrating the F0 code to that foundation.
Branch: `feat/f1-engineering-foundation` (T1), later one branch per slice · Delivery: `ask-on-risk`, chain strategy `feature-branch-chain` (cached from F0) · Runner: Vitest (`pnpm test`).

## Specs

- **S1** (user, 2026-12-05, verbatim): "debemos usar buenas practicas de programación, arquitectura como la hexagonal, screammin, feature slincing, clean ... cuando aplique y pratones de diseño que mejor se adapte a nuestra solucion, tambien debemos tener buenas pracitcas de nombramiento, largo de archivos, tene un linter como biome o eslint con reglas como [...] esa son ejemplos pero usa las qu emejor se adapten". Detailed in PRD §7.1 (Arquitectura, Código, Calidad automatizada).
- **S2** (user, verbatim): "tambien debemos tener cobertura más cercana al  100% posible con vitest y testing library cuando aplique, prueba e2e tambien respetando la piramide de test, o cualuquier otro tipo de prueba que consideres." PRD §7.1 Pruebas, §17.
- **S3** (user, verbatim): "evitemos los comentarios al máximo mejor preocuparnos por tener codigo corto legible con buen nombramiento para que se autoexplique".
- **S4** (user, verbatim): "tener todo muy bien documentando con sistema de changelog y versionado semantico con tags, tambien integrado con husky para asegurar calidad de linter  y tests antes de cada commit y podemos usar linter como markdown cli, lo otro de deja todo listo para tambien se peuda usar tipo npx o pnpm dlx." PRD §7.1 Entrega.
- **S5** (user, verbatim): "Tambien en ts con tipado estricto y las mejores pracitcas de TS en el tsconfig, ts."
- **S6** (user, verbatim): "guiate muhco de este proyecto /home/jaidiver/projects/app-builder [...] separando el /home/jaidiver/projects/app-builder/config del src y en el config separa por vitest, biome, eslint, tools, tsconfig, types [...] colocando cada archivo de test unitario al lado de la funcionalidad [...] se testea solo lo referentes a cada archivo o fucnionalidad y el resto se mockea [...] colocar los mocks en una carpeta aparte de data o mocks, en cuando a vite usar paquets de alias imports para que podamos usar alias import en todo sin problemas."
- **S7** (user, verbatim): "no olvidfes que usamos pnpm y aplicamos las mejores practicas de ciberseguiridad". PRD §7.1 Seguridad de la cadena de suministro.
- **S8** (user, verbatim): "Al final desde el inicio el codigo debe tener el criterio que se busca con los cuatro lentes del RDD."
- **S9** (PRD §16 F1 row): mode, `assess`, STATUS/START, consent, capture with `llm-api` (OpenAI-compatible and Anthropic), commit-range review (`--base-ref`/`--committed-only`, RF-A4), admission, refuter, correction, validator, burn, `validate`, `invalidate`, `abandon`, single contract as resource and prompt, server `instructions` and hook recipes, over `stdio`. Exit: contract tests against the fixtures and E1 end-to-end scenarios.

## Tasks

| ID | Specs | Route | Status | Evidence |
|---|---|---|---|---|
| T1 | S1–S8 | delegated (context backstop) | done `b6db2aa`, `578629f` (see L5–L8) | `config/` shims (Biome, ESLint 10 + check-file + local hexagonal plugin, strict tsconfig, Vitest, tsdown, Stryker, commitlint); F0 migrated to `src/snapshot/` (domain/application/infrastructure, 128 source files, 82 test files); 384 tests, coverage 100/100/100/100; oracle 25/25 + index 7/7; lint, typecheck, build, `audit --prod` green; bench oracle match `true` |
| T2 | S9 | tbd | pending | Mode (RF-M) |
| T3 | S9 | tbd | pending | `assess` with commit ranges (RF-A) |
| T4 | S9 | tbd | pending | STATUS/START and consent (RF-S, RF-C) |
| T5 | S9 | tbd | pending | Reviewer backend `llm-api` (§12) |
| T6 | S9 | tbd | pending | Capture, admission, refuter, correction, validator (RF-R) |
| T7 | S9 | tbd | pending | Burn, `validate`, `invalidate`, `abandon` (RF-K, RF-G, RF-X) |
| T8 | S9 | tbd | pending | MCP surface over stdio: `review` tool, typed tools, resources, prompt, instructions (§8, RF-H, RF-T) |
| T9 | S9 | tbd | pending | Contract tests against fixtures and E1 end-to-end |

## Log

- **L1** (2026-12-05, user): "si, bórralas y empieza con F1, ahora hay algo que es super importante y que debe quedar en el PRD [...]" (full standards request quoted in S1–S8).
- **L2** (2026-12-05): The merged F0 branches were deleted locally and on the remote. app-builder conventions were mapped by a read-only explorer: root config shims pointing into `config/<tool>/`; Biome 200 lines per file and cognitive complexity 20; ESLint check-file (no `index`, tests in `__test__/`, kebab-case), 80 lines per function, depth 3, no `as`, local hexagonal import-boundary plugin; Vitest v8 coverage at 100 %; husky pre-commit with lint-staged; markdownlint-cli2 with MD013 and MD060 disabled; no commitlint, release tooling or pnpm security settings (designed fresh).
- **L3** (2026-12-05) Decisions taken as sensible defaults (PRD §7.1):
  - Aliases are Node subpath imports (`#*` → `./src/*`), so Node, TypeScript, Vitest and the published package resolve them natively.
  - Loops stay allowed: the binary parsers need them. `as` assertions are banned.
  - Test doubles live in `src/testing/`.
  - Releases use release-please.
  - Mutation testing (Stryker) and property-based tests (fast-check) are added.
  - Testing Library is deferred to F4, the first phase with a UI.
- **L4** (2026-12-05): PRD §7.1, objective O8 and the §17 pyramid line were committed as `9c2f3e1`.
- **L5** (2026-12-05/06, T1 RED → GREEN for new behavior): the ESLint config test (`config/eslint/__test__/eslint-config.test.ts`), the hexagonal rule test (`config/tools/eslint-plugin-hexagonal/rules/__test__/layer-boundaries.test.mjs`) and the CLI test (`src/server/presentation/cli/run-cli/__test__/run-cli.test.ts`) were written first. RED: 9/9 config tests failed with `Could not find config file`; the rule and CLI suites failed with `Cannot find module`. GREEN after implementing: 43/43. The `#testing` import gate is part of the hexagonal rule (`testingImport`), so production code cannot import `src/testing/`.
- **L6** (2026-12-05/06, T1 migration): baseline before moving code, `node --test` 32/32. After the migration the same cases pass under Vitest: oracle suite 25 tests (the 22 F0 tests; the namespace loop became 4 `it.each` cases), index reader 7/7, identity checks moved to `tagged-digest`, `paths-digest` and `snapshot-identity` tests. `pnpm bench:freeze -- --runs 1` on `assets/gentle-ai`: every configuration matches the oracle tree (`[fresh]`/`[stale]` … `shares one identity: true`), with the same remote calls as F0 L5 (160, 3556 / 160, 6643), rehashed 30 / 2901 and 63 objects written. Behavior is unchanged.
- **L7** (2026-12-06, T1 deviations and findings):
  1. ESLint is 10.16.0, not 9: the registry marks every 9.x release deprecated ("no longer supported"). Flat config is unchanged.
  2. The ESLint parser is `@babel/eslint-parser` with the `typescript` parser plugin, not `typescript-eslint`: `@typescript-eslint` 8.74 needs `typescript <6.1` or a `>=7.1` prerelease, and TypeScript 7.0.2 (kept from F0) has no JS API. Type-aware lint rules are not available until typescript-eslint supports TS 7.
  3. pnpm 12.26.0 ignores `engine-strict` and `save-exact` in `.npmrc` (proved in a scratch copy: an impossible `engines.node` installs fine and `pnpm add` writes `^`). They live in `pnpm-workspace.yaml` as `engineStrict` and `saveExact`, where both are enforced; no `.npmrc` is shipped. Verified settings: `minimumReleaseAge: 1440`, `blockExoticSubdeps`, `trustPolicy: no-downgrade`, `strictDepBuilds`, `dangerouslyAllowAllBuilds: false`, `allowBuilds: {}`, and `permissions.tsdown.skills: false` (pnpm 12 asks before letting a package install agent skills; tsdown asked and was denied).
  4. Stryker cannot rewrite `tsconfig.json` with TypeScript 7 (`ts.parseConfigFileTextToJson is not a function`); its `tsconfigFile` points to a path outside the sandbox so the rewrite is skipped. Vitest never type-checks, so nothing depends on it.
  5. Domain errors stay typed exceptions (`RepositoryFeatureUnsupportedError`, `RepositoryLayoutError`) instead of result types (PRD §7.1 patterns): switching would change the F0 contract that the oracle suite asserts. Revisit when T3/T6 map refusals to reason codes.
  6. `node:crypto` is the only external module the domain may import (SHA-1 object ids and the SHA-256 identity); the hexagonal rule allowlists it. Domain byte handling uses `Uint8Array` helpers instead of `Buffer`.
  7. Unit tests mock every imported unit that has its own logic (other domain units, application steps, adapters, isomorphic-git); value helpers (`bytes/*`, `frame-object`, `config-key`, `is-defined`, constants) run for real. The Node FS adapter is tested against a real temp directory because it is the boundary itself. Property tests (fast-check) cover the index reader, the config parser, EOL stats and conversion, and the byte helpers.
  8. Markdown lint fixes in `docs/` and `odd/`: blank lines around headings, lists and tables; `<ns>` placeholders put in code spans; four bold labels in PRD §7.1 became `####` headings (the six sub-blocks are now consistent, wording unchanged). MD033 allows only `<a>`, because the questions log uses `<a id>` anchors that the PRD links to. A markdownlint `--fix` pass renumbered one list in Q40 to 6–8; it was restored to 1–3 by hand.
  9. Not applied, for the parent to decide: the package keeps `"private": true` while PRD RF-T3 (scoped `@jagoqui/rdd` on GitHub Packages, private) is pending, and `publishConfig.access: "public"` conflicts with that decision. GitHub Actions are pinned to commit SHAs (checkout v7.0.1, setup-node v7.2.0, release-please-action v5.0.0).
  10. Side effect: one `pnpm pack` ran `prepare` without `HUSKY=0`, so husky set `core.hooksPath=.husky/_` in `.git/config` and created the ignored `.husky/_/`. Not reverted (that would be another git mutation). With it, the new hooks run on the next commit.
  11. `pnpm test:mutation` (Stryker over `src/**/domain/**`): mutation score 94.40 % (1202 killed, 12 timed out, 69 survived, 3 without coverage); thresholds high 90, low 80, break 70. Survivors are listed in `reports/mutation/index.html` (git-ignored) and are the starting point for hardening domain tests.
  12. Dev-only audit advisories remain (`pnpm audit`: 6 moderate, 1 low, all under `@stryker-mutator/core` → `qs`/`minimatch` and `markdownlint` → `katex`); `pnpm audit --prod` is clean.
- **Layout** (src, depth 4; `__test__/` folders omitted):

  ```text
  src/main.ts
  src/server/presentation/cli/run-cli
  src/shared/{application/map-limit, domain/is-defined}
  src/snapshot/domain/{bytes, candidate-tree, eol, file-stat, git-attributes, git-config, git-index, git-object, head, identity, namespace, refusal, repository-layout}/<unit>
  src/snapshot/application/{diff-trees, freeze-current-changes, leading-directory-check, load-index, persist-objects, ports, read-commit-tree, refresh-entry/<unit>, resolve-head-commit}
  src/snapshot/infrastructure/{gitattributes-reader, has-error-code, isomorphic-git-fs, isomorphic-git-object-reader, latency-repository-fs, loose-object-store, node-repository-fs, object-database, repository-layout-reader, repository-ports}
  src/testing/{fixtures/{git-index-bytes, git-oracle, git-sandbox, worktree-files}, mocks}
  ```

- **L8** (2026-12-06): Independent verifier for risk item 5 (dependencies, CI, release, hooks).
  - Every re-run check passed:
    - install, lint, typecheck and build;
    - 384 tests at 100 % coverage;
    - `audit --prod` clean;
    - `node src/main.ts` and the packed tarball run.
  - 14 of 16 injected violations were caught. Three new adversarial oracle probes (linked-worktree CRLF, staged directory rename, `core.filemode=false`) matched `git write-tree`.
  - Blocker B1: the CI did not run commitlint. Fixed in one correction batch: a CI step lints the PR commit range with `fetch-depth: 0`.
  - The same batch also fixed three notes:
    - N1: files directly under `src/`, such as the composition root, may no longer import `#testing`. The rule test was RED, then GREEN.
    - N5: Dependabot `cooldown` of 1 day, to match `minimumReleaseAge`.
    - N6: `install-git-hooks.mjs` skips husky when `HUSKY=0`.
  - The verifier's probes were added as `freeze-current-changes.adversarial.integration.test.ts`.
  - Recheck: lint, typecheck and 388 tests in 85 files all green; commitlint rejects a non-conventional message. The local `commit-msg` hook also rejected the first commit attempt (body lines over 100 characters) before it passed.
  - Open notes:
    - N2: no rule enforces one exported unit per file.
    - N3: no publish job yet; it waits on the RF-T3 decision.
    - N4: `audit --prod` instead of a full audit, because of 7 dev-only advisories.
    - N7: the transitive dev dependency `lightningcss` is MPL-2.0 and is not shipped.
  - User decisions pending: keep the husky hooks active (they are, since `core.hooksPath=.husky/_`), and private GitHub Packages (RF-T3) versus public npm.
  - Commits: `b6db2aa` (toolchain), `578629f` (migration). This log entry is committed separately.
- **Next step:** T2 (mode, RF-M).
