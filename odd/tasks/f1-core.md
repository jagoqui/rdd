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
| T2 | S1–S9 | delegated | done, commits `e821fc0`, `2ddae14`, `7a8b087`; recheck PASS (see L9–L17) | Mode (RF-M): `src/mode/` (domain/application/infrastructure, 53 source files plus the schema, 37 test files); `RepositoryFs`, `FileStat`, the Node FS adapter and git-dir discovery extracted to `src/shared/`; derived `rdd.rdd-mode-status/v1` schema validated with `ajv` 8.20.0 (dev); 668 tests, coverage 100/100/100/100; lint, typecheck, build green; verifier blocker B1 fixed (L12), clone-first precedence (L13), global write refused under `RDD_ENABLED` (L14) |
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
- **L9** (2026-12-06, T2 RED → GREEN, test-first per RF-M rule): every unit test was written before its unit and failed with `Cannot find module`.
  - Domain: RED 19/19 files; GREEN 19 files, 188 tests. Covers RF-M2 (`resolve-mode-status`, one case per PRD table row, plus fail-closed reads), the derived contract (`resolve-mode-status.contract.test.ts`, all 48 level combinations validated with `ajv`), RF-M3 (`gate-mode-operation`), RF-M4/RF-M6 (`parse-workspace-settings`, `is-safe-settings-dir`), the global sources of Q16 (`parse-env-mode`, `parse-global-state`, `encode-global-state`) and the clone override (`serialize`/`decode`/`create-override-record`, `override-digest`, `generation-file-name`, `parse-generation-file-name`, `clone-setting-of`, `plan-clone-change` for RF-M1 `--scope clone` and `--expected-revision`).
  - Application: RED 7/7; GREEN 26 files, 213 tests (`read-mode-status`: global OFF short-circuit and re-read on every call; `change-global-mode`, `change-clone-mode`, `run-mode-command`, `authorize-mode-operation`).
  - Infrastructure and shared adapters: RED 12/13 (the one passing file was the earlier unit test); GREEN 47 files, 278 tests in `src/mode` and `src/shared`. One real-directory integration test per adapter: `local-global-mode-settings`, `local-workspace-mode-settings`, `local-clone-mode-store` (real repository with a linked worktree and two concurrent writers), `node-exclusive-file-writer`; plus `run-mode-command.local.integration.test.ts` end to end, validating every status against the schema.
  - Shared extraction first, behavior unchanged: the full suite stayed green (390 tests) before any mode code; the freeze suites (oracle included) pass after the change, 7 files and 32 tests.
  - Final: `pnpm test` 126 files, 647 tests, coverage 100 % (statements 1188/1188, branches 683/683, functions 276/276, lines 1120/1120); `pnpm lint`, `pnpm typecheck` and `pnpm build` green.
- **L10** (2026-12-06, T2 design and deviations):
  1. No neutralized schema for `rdd-mode-status` exists in `.agents/reference/contracts/v2/`. The shape is derived from RF-M1 and the reference `RDDModeStatus` (`assets/gentle-ai/internal/reviewtransaction/rdd_mode.go`): `schema`, `global`, `workspace`, `clone`, `effective`, `source` and optional `revision`; an empty string means "no value", as in the reference. It lives in `src/mode/domain/mode-status/rdd-mode-status.schema.json` (`$id` `https://rdd.local/schema/rdd-mode-status/v1.json`, PRD §9 pattern). Two differences from the reference: the added `workspace` level (RF-M), and the PRD vocabulary `clone` for the field and the source instead of the reference `clone_local`. `reach` is dropped because PRD §10 has no legacy location.
  2. Precedence follows the PRD RF-M table: global OFF, then workspace OFF, then clone OFF, then workspace ON, global ON and `default`. Q39 point 2 lists clone before workspace; the two differ only in the reported source when both are OFF. Superseded by the user decision in L13 (clone first).
  3. PRD edit (RF-M2, one sentence): the accepted `RDD_ENABLED` values were not specified. Added: `on`/`true`/`1` and `off`/`false`/`0`, case-insensitive; empty or absent is "no value" and falls back to `~/.<ns>/state.json`; anything else is invalid (OFF). No product decision changed.
  4. The clone override replicates the reference record (`rdd.rdd-mode-override/v1`, generations `gen-%010d.json`, `mode` `off` or `inherit`, SHA-256 revision over the record under the domain `rdd.rdd-mode-override-digest/v1`, canonical bytes required on read). `--expected-revision` defaults to the current head like the reference; a corrupt head can be repaired with a new generation. Clearing the clone override while the global level is OFF is refused with `rdd_disabled`, like the reference.
  5. Generations are published with a new shared port, `ExclusiveFileWriter` (`src/shared/infrastructure/node-exclusive-file-writer/`): temp file, fsync, `link(2)` (fails if the name exists), fsync of the directory. `RepositoryFs.writeFileAtomic` replaces the target on rename, so two writers with the same expected revision could both "win"; with `link` exactly one does (integration test). The global `state.json` still uses `writeFileAtomic` (replace is intended there). `writeFileAtomic` does not fsync the directory (PRD §10 asks for it); not changed, to keep snapshot behavior identical.
  6. Shared extraction (two capabilities need them): `RepositoryFs` → `src/shared/application/ports/`, `FileStat` → `src/shared/domain/file-stat/`, `hasErrorCode` and the Node FS adapter → `src/shared/infrastructure/`, `parseGitdirFile` and `RepositoryLayoutError` → `src/shared/domain/git-directory/`, and `resolveGitDir`/`resolveCommonDir`/`readTextFile` extracted from the snapshot layout reader into `src/shared/infrastructure/git-directory/`. The snapshot reader delegates to them; its unit test now mocks them and the gitdir cases moved to the shared tests. Outside the allowed surfaces, `scripts/bench-freeze.ts` had to follow the move (two import paths); `config/` was not changed.
  7. New mode refusal codes, not in Anexo B: `clone_mode_unavailable`, `clone_mode_revision_mismatch`, `clone_mode_generation_exhausted`, `global_mode_set_by_environment` (L14) (plus `rdd_disabled`). T8 maps them to the failure envelope.
  8. Fail-closed choices: a symlinked, non-regular or over 1 MiB workspace `settings.json` counts as invalid (OFF) and is not read; an unsafe `settingsDir` (absolute, `..`, NUL) also counts as OFF. An unreadable clone store refuses clone writes with `clone_mode_unavailable` and counts as OFF in status.
  9. Snake_case JSON keys go through key constants, because Biome `useNamingConvention` rejects them in object literals, quoted or not.
  10. Not in T2: RF-M5 (gateway, after F1); wiring the RF-M3 gate into each mutating verb (T4, T6, T7) and the MCP surface (T8). `authorizeModeOperation` re-reads every level on each call (RF-M6) and returns the typed `rdd_disabled` refusal with its continuation (Q39 point 3, local).
- **L11** (2026-12-06, T2 open questions for the parent):
  1. Precedence when workspace and clone are both OFF: closed in L13 (`clone`, Q39 point 2).
  2. With `RDD_ENABLED` set, `mode enable|disable --scope global` still wrote `~/.rdd/state.json` while the variable kept deciding. Closed in L14: refused.
  3. Contract naming: `clone` (PRD RF-M) or the reference `clone_local` for the field and the source of `rdd.rdd-mode-status/v1`. Closed in L16: `clone`.
- **L12** (2026-12-06, T2 correction batch for verifier blocker B1, the guard failed open from a subdirectory):
  - Cause: `resolveGitDir` only looks at `<path>/.git`, so a path inside the repository gave "no repository" (clone level treated as no value), and the workspace adapter read `<path>/.platform-agentic/settings.json` relative to the given path.
  - RED first: `run-mode-command.fail-closed.integration.test.ts` with the verifier's probe plus the workspace, linked-worktree, nested-write and broken `.git` variants: 5 of 6 failed (`allowed: true` where `rdd_disabled` was expected); the sixth, a path outside any repository, was already correct and stays as a guard.
  - Fix, GREEN: new shared unit `findWorktree` (`src/shared/infrastructure/git-directory/find-worktree/`) walks up from any path to the nearest directory whose `.git` is a directory or a `gitdir:` file, like git. `locateModeDirectory` (clone level) and the local workspace adapter both use it, so both levels read the same root, and a clone override written from a subdirectory lands in the enclosing clone. A linked worktree shares the clone override through the common dir and reads its own workspace settings (RF-M7). Verified GREEN: 290 tests in `src/mode` and `src/shared`.
  - Decision: a path inside no repository keeps "no clone level" (status `default`, clone writes refused with `clone_mode_unavailable`), because the mode contract and the reference already treat a non-repository as having no clone level; the workspace file is then read relative to the given path. It is not forced to OFF. An enclosing `.git` file that is not a valid gitdir file is not skipped: the error propagates and the level counts as OFF (invalid), so a corrupt worktree marker cannot open the guard.
  - The outside-a-repository status and the gate status are now validated against the schema in the same test file (both helpers assert it on every result).
  - Final: lint, typecheck and build green; `pnpm test` 128 files, 659 tests, coverage 100 % (statements 1199/1199, branches 689/689, functions 278/278, lines 1131/1131). B2, L11.1 and L11.3 are untouched, waiting for the user.
- **L13** (2026-12-06, user decision on L11.1, applied in one batch): "when the workspace level and the clone level are both OFF (global ON or unset), `mode status` reports `source: clone`, and the `rdd_disabled` continuation points to `mode enable --scope clone`. This follows Q39 point 2: the order of deciding sources is global (OFF), then clone (OFF), then workspace (OFF), then default."
  - RED first: the tests that encode the new order were changed before the resolver. 4 failed: two in `resolve-mode-status.test.ts` (clone off over a workspace off; an invalid clone over an invalid workspace), `run-mode-command.local.integration.test.ts` (status and `rdd_disabled` continuation `mode enable --scope clone` with both OFF) and the linked-worktree case in `run-mode-command.fail-closed.integration.test.ts` (both OFF reports `clone` for the linked worktree too). Added passing cases that pin the order: global OFF over clone and workspace OFF, and workspace OFF still decides when the clone has no value.
  - GREEN: `resolve-mode-status.ts` now checks global, clone, workspace, then workspace ON, global ON and default. The gate needed no change: it picks the continuation from the deciding source, so `clone` gives `mode enable --scope clone` and `workspace` still gives the settings edit. The B1 fail-closed behavior is unchanged (the fail-closed suite stays green). 264 tests in `src/mode`.
  - `docs/PRD.md` RF-M table: the row "sin valor u ON | OFF | cualquiera | OFF | `workspace`" became "sin valor u ON | cualquiera | OFF | OFF | `clone`" and the row "sin valor u ON | sin valor u ON | OFF | OFF | `clone`" became "sin valor u ON | OFF | sin valor | OFF | `workspace`". No other wording changed.
  - L11.1 is closed. L11.2 and L11.3 stay open, waiting for the user; B2 was not touched.
- **L14** (2026-12-06, user decision on L11.2 / B2): "Rechazar". Applied by the parent inline (one understood change, about 40 lines).
  - Rule: while `RDD_ENABLED` has any non-empty value (valid or not), `mode enable|disable --scope global` writes nothing and returns `outcome: refused`, `reason: global_mode_set_by_environment`, with the fresh status. Clone writes are unaffected.
  - RED first (6 failing): `change-global-mode.use-case.test.ts` (on and off), the adapter `isSetByEnvironment` cases (off, invalid, unset) and `run-mode-command.local.integration.test.ts`. GREEN: new port method `GlobalModeSettings.isSetByEnvironment`, adapter `parseEnvMode(env.RDD_ENABLED) !== 'unset'`, `ModeChangeRefusal` type, guard at the top of `changeGlobalMode`.
  - Observed: lint exit 0, typecheck, build green; `pnpm test` 128 files, 668 tests, coverage 100/100/100/100.
  - New refusal code for T8's failure envelope: `global_mode_set_by_environment`. L11.3 and Q40 still open.
- **L15** (2026-12-06, Q40 legacy safety net): the parent asked again whether to add it; the user answered "Queda por fuera". This matches the earlier answer already recorded in `docs/discovery/questions-log.md` Q40 (2026-12-04): `.sinergia/config.json` (`rddEnabled`) and `SINERGIA_RDD` are ignored entirely, no `-legacy` sources, no migration warning. The question should not have been asked; the Q40 entry was already resolved. No code or PRD change. L11.3 is the last open T2 question.
- **L16** (2026-12-06, user decision on L11.3): "Clone". The field and the deciding source of `rdd.rdd-mode-status/v1` stay `clone` (PRD RF-M, CLI `--scope clone`); the reference name `clone_local` is not adopted. No code change. All T2 product questions (L11.1-L11.3, Q40) are closed.
- **L17** (2026-12-06, independent recheck of B1 and B2, limited to those blockers plus the L13 precedence): verdict B1 PASS, B2 PASS, no new blocker. Probes ran through `authorizeModeOperation` and `runModeCommand` with real `git init` repos and linked worktrees, isolated HOME and TMPDIR. Observed: lint and typecheck exit 0, `pnpm test` 128 files, 668 tests, coverage 100/100/100/100; the 32-case precedence matrix had 0 mismatches; 25 rounds of 4 concurrent clone writers with the same expected revision gave exactly one `applied`; `RDD_ENABLED` values `on`, `off`, `true`, `0`, `garbage` all refused global writes and wrote nothing; `SINERGIA_RDD` and `rddEnabled` were ignored. Scratch removed by the parent.
  - Advisory A1 (open, not a regression): `findWorktree` only accepts a `.git` that is a directory or a regular file, so a symlinked `.git` is skipped and the clone level reads as absent (`allowed: true`). The snapshot `resolveGitDir` has the same limit.
  - Advisory A2 (open): dangling linked-worktree metadata (`.git` gitdir file pointing nowhere, missing `commondir`, or a removed gitdir) reads as an empty clone store, so the gate allows. RF-M2 says an unreadable level counts as OFF; git itself errors on all of these repositories.
  - Advisory A3 (by design): a whitespace-only `RDD_ENABLED` counts as "no value" (PRD RF-M2: empty or absent).
  - Per the correction bounds, new findings do not earn a second correction batch. A1 and A2 wait for the user's decision on whether to harden them in T2 or in T8.
  - Commits: `e821fc0` (shared extraction), `2ddae14` (mode domain, schema, `ajv`), `7a8b087` (use cases, adapters, global refusal). Risk: items 1, 2 and 4 (persisted override format, the guard, compare-and-set writers).
- **Layout added by T2** (src, `__test__/` folders omitted):

  ```text
  src/mode/domain/{mode-setting, mode-status/resolve-mode-status, mode-gate/gate-mode-operation, json/{is-json-object, parse-json-object}, global-state/{parse-env-mode, parse-global-state, encode-global-state}, workspace-settings/{parse-workspace-settings, is-safe-settings-dir}, clone-override/{serialize-override-record, override-digest, encode-override-record, decode-override-record, create-override-record, generation-file-name, parse-generation-file-name, clone-setting-of, plan-clone-change}}
  src/mode/application/{ports, mode-command, settle-level-setting, read-clone-reading, read-mode-status, change-global-mode, change-clone-mode, run-mode-command, authorize-mode-operation}
  src/mode/infrastructure/{local-global-mode-settings, local-workspace-mode-settings, local-clone-mode-store, locate-mode-directory, read-clone-head, local-mode-ports}
  src/shared/{application/ports/{clock, exclusive-file-writer, repository-fs}, domain/{file-stat, git-directory/{parse-gitdir-file, repository-layout-error}}, infrastructure/{has-error-code, node-repository-fs, node-exclusive-file-writer, system-clock, git-directory/{read-text-file, resolve-git-dir, resolve-common-dir, find-worktree}}}
  ```

- **Next step:** commit T2 (parent), then T3 (`assess`, RF-A).
