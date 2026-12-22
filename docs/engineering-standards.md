---
id: engineering-standards
version: 1.0.0
status: draft
language: en
source_reference:
  - /home/jaidiver/projects/app-builder
  - /home/jaidiver/projects/AI/rdd
applies_to: TypeScript projects managed with pnpm
---

# Engineering standards

This document defines the conventions every TypeScript project in this ecosystem follows. Each rule has a stable ID (`ENG-<AREA>-<NNN>`). Other projects reference rules by ID and must not renumber them.

Keywords: MUST means mandatory and enforced by tooling when a tool exists. SHOULD means expected; deviations need a written reason in the pull request.

## Reference projects

| Project | Absolute path | Role in this document | Maturity |
|---|---|---|---|
| app-builder | `/home/jaidiver/projects/app-builder` | Primary template for architecture, `config/` layout, Biome and ESLint rules, custom ESLint hexagonal plugin, custom check scripts, Husky and lint-staged hooks, and the test pyramid. | Mature. Angular frontend, so Angular-only rules (`check-angular-filenames`, Tailwind checks, Angular file suffixes) are intentionally not copied. |
| rdd | `/home/jaidiver/projects/AI/rdd` | Applied case for backend-style TypeScript (MCP server, hexagonal layers under `src/`, `config/` shims, quality lenses). Source of the RDD quality lenses (`ENG-QUALITY`) and the package-publishing rules (`ENG-RELEASE`, `ENG-PKG`). | In progress. Its `docs/PRD.md` §7.1 states the same standards in Spanish; where the two differ, this document wins. |

Projects that adopt this document copy the rules, not the code. When a rule cites a reference, use the reference only to confirm the intent; do not copy Angular-specific or product-specific code.

## ENG-PKG: Package manager and supply chain

- **ENG-PKG-001** MUST use pnpm only. Do not commit `package-lock.json` or `yarn.lock`.
- **ENG-PKG-002** MUST pin the package manager with the `packageManager` field in `package.json` (for example `pnpm@<version>`), enforced through corepack.
- **ENG-PKG-003** MUST set `engines` with the minimum supported Node.js version.
- **ENG-PKG-004** MUST install in CI with `pnpm install --frozen-lockfile`.
- **ENG-PKG-005** MUST set `ignore-workspace=true` and `strict-peer-dependencies=false` in `.npmrc` unless the project is a workspace.
- **ENG-PKG-006** MUST run `pnpm audit` in CI and in the `pre-push` hook.
- **ENG-PKG-007** MUST keep lifecycle build scripts disabled except those explicitly approved (`allowBuilds` in pnpm configuration).
- **ENG-PKG-008** SHOULD pin dependency versions exactly for runtime dependencies and review updates in pull requests (Renovate or Dependabot).
- **ENG-PKG-009** MUST NOT commit secrets, tokens or `.env` files. Commit only `.env.example` with placeholder values.
- **ENG-PKG-010** SHOULD enable provenance when publishing packages from CI.

## ENG-LAYOUT: Repository layout

- **ENG-LAYOUT-001** Configuration lives in `config/`, grouped by tool. Source lives in `src/`. Scripts live in `scripts/`. Nothing else holds configuration files that tools must find at the root, except files that tools require at the root by contract (for example `package.json`, `tsconfig.json`, `vitest.config.ts`, `biome.json`, `eslint.config.mjs`, `.lintstagedrc.json`, `.markdownlint-cli2.jsonc`, `.npmrc`, `.gitignore`, `.editorconfig`).
- **ENG-LAYOUT-002** The `config/` folder MUST use this structure, one folder per tool:

  ```text
  config/
    biome/        biome.json, plugins/ (GritQL rules)
    eslint/       eslint.config.mjs
    tools/        local ESLint plugins and custom check scripts
    tsconfig/     tsconfig.base.json and one tsconfig per target (src, test, node, e2e)
    types/        ambient declarations (*.d.ts)
    vite/         vite.config.base.ts, vitest.config.base.ts, testing/ (setup files)
  ```

- **ENG-LAYOUT-003** Root configuration files are thin shims that extend the files in `config/`. Example: `eslint.config.mjs` re-exports `config/eslint/eslint.config.mjs`.
- **ENG-LAYOUT-004** Source code is organized by capability first (screaming architecture), then by layer (ENG-ARCH rules). Folder names name business capabilities, never frameworks or technologies.
- **ENG-LAYOUT-005** `src/testing/` holds mocks, fixtures and factories. Only test files may import from it (ENG-TEST-005).
- **ENG-LAYOUT-006** Generated output (`dist/`, `coverage/`, reports) MUST be ignored by Git and by every linter.

## ENG-ARCH: Architecture

- **ENG-ARCH-001** Use hexagonal architecture (ports and adapters) with clean architecture layers inside each capability.
- **ENG-ARCH-002** Each capability folder under `src/` contains these layers, and only these:
  - `domain/`: entities, value objects, pure rules. No I/O, no framework, no environment access.
  - `application/`: use cases and ports (interfaces the application needs from the outside). Depends only on `domain/`.
  - `infrastructure/`: outbound adapters that implement ports (file system, git, network, clock, environment). Depends on `application/` and `domain/`.
  - `presentation/`: inbound adapters (CLI, HTTP, MCP tools, handlers). Depends on `application/` only.
- **ENG-ARCH-003** Dependency direction is strictly inward: `presentation` and `infrastructure` may depend on `application` and `domain`; `application` may depend on `domain`; `domain` depends on nothing in the project except other `domain` modules.
- **ENG-ARCH-004** Enforce ENG-ARCH-003 with a custom ESLint rule (`hexagonal/no-invalid-architecture-imports` in `config/tools/eslint-plugin-hexagonal/`). The rule MUST fail on any import that crosses a layer in the wrong direction and on imports between capabilities that bypass their public entry.
- **ENG-ARCH-005** Use feature slicing inside each layer: one folder per unit (use case, entity, adapter). Example: `domain/identity/identity.ts` with its test in `domain/identity/__test__/identity.test.ts`.
- **ENG-ARCH-006** A capability exposes a public entry file (`index.ts` is forbidden by ENG-NAME-004, so use a named entry such as `snapshot.public.ts`). Other capabilities import only from that entry.
- **ENG-ARCH-007** Ports are named `<capability>.port.ts` and contain interfaces only. Implementations are named `<technology>-<capability>.adapter.ts`.
- **ENG-ARCH-008** Dependency injection is explicit: a composition root (for example `src/main.ts` or `src/compose.ts`) builds adapters and passes them to use cases. Use cases never construct their own infrastructure.
- **ENG-ARCH-009** Domain errors are typed values or typed error classes with a stable `code` field. Infrastructure errors are translated to domain or application errors at the adapter boundary.
- **ENG-ARCH-010** Prefer these design patterns when they fit the problem, and do not add a pattern without a concrete need: Strategy (replace `switch` with a lookup table or strategy map), Factory (object creation with invariants), Adapter (ports), Repository (persistence port), Result or discriminated union (expected failures), Decorator (cross-cutting behavior such as logging or retry), Composition root (wiring).
- **ENG-ARCH-011** Avoid patterns that add indirection without a second implementation or a test seam: no Singleton for state that tests must reset, no service locator, no inheritance hierarchies deeper than one level.

## ENG-NAME: Naming and file structure

- **ENG-NAME-001** File and folder names use `kebab-case` for everything under `src/`, `scripts/`, `config/` and `e2e/`.
- **ENG-NAME-002** Files that declare a role use a suffix: `.port.ts`, `.adapter.ts`, `.use-case.ts` (or `.case.ts`), `.model.ts`, `.types.ts`, `.schema.ts`, `.constants.ts`, `.state.ts`, `.contracts.ts`. Types-only files (`.types.ts`, `.model.ts`, `.schema.ts`, `.port.ts`, `.constants.ts`) are exempt from the coverage requirement in ENG-TEST-002.
- **ENG-NAME-003** Test files use `<unit>.test.ts` and live in a `__test__/` folder next to the unit under test (ENG-TEST-001).
- **ENG-NAME-004** `index.ts` files are forbidden. Use explicit file names so every import shows where code comes from.
- **ENG-NAME-005** Variables and functions use `camelCase`. Types, interfaces, classes, enums and enum members use `PascalCase`. Module-level constants that are true constants use `CONSTANT_CASE`.
- **ENG-NAME-006** Names MUST be descriptive and read as a sentence. Abbreviations are forbidden except widely known ones (`id`, `url`, `http`, `io`, `fs`).
- **ENG-NAME-007** Boolean names start with `is`, `has`, `can`, `should` or `was`. Functions start with a verb (`load`, `parse`, `build`, `assert`). Factories start with `create` or `make`.
- **ENG-NAME-008** Do not use type prefixes (`IUser`, `TUser`) or Hungarian notation.
- **ENG-NAME-009** Interfaces and type aliases are named by what they describe, not by their kind.
- **ENG-NAME-010** A function name states its effect. A pure function never has a name that implies I/O, and an I/O function never has a name that implies a pure computation.
- **ENG-NAME-011** Use the same name for the same concept across all layers. Do not rename a concept while crossing a boundary.
- **ENG-NAME-012** Do not use a file or folder name that repeats its parent folder name (`snapshot/snapshot.ts` is forbidden when a clearer name exists).

## ENG-CODE: Code size and shape

- **ENG-CODE-001** A function MUST NOT exceed 80 lines (`max-lines-per-function`). Prefer 20 lines or fewer.
- **ENG-CODE-002** A file SHOULD NOT exceed 300 lines. A file above 400 lines MUST be split by responsibility. These limits are project defaults; a project may change them only in `config/`, with the reason recorded in its changelog.
- **ENG-CODE-003** Nesting depth MUST NOT exceed 3 (`max-depth`). Nested callbacks MUST NOT exceed 3 (`max-nested-callbacks`).
- **ENG-CODE-004** Cognitive complexity per function MUST NOT exceed 20 (`noExcessiveCognitiveComplexity`).
- **ENG-CODE-005** Use early returns and guard clauses instead of nested conditions.
- **ENG-CODE-006** `switch` statements are forbidden. Use a literal object lookup table or a strategy map.
- **ENG-CODE-007** Nested ternary expressions are forbidden.
- **ENG-CODE-008** `++` and `--` are forbidden except in the afterthought of a `for` loop.
- **ENG-CODE-009** Use `const` by default. `let` is allowed only when reassignment is required, and `var` is forbidden.
- **ENG-CODE-010** Use arrow functions and expression-style declarations (`const fn = () => {}`). Use `function` declarations only when hoisting is required.
- **ENG-CODE-011** Leave one blank line before every `export` and every top-level `function` declaration.
- **ENG-CODE-012** Prefer `for...of`, array methods and early returns over index manipulation.
- **ENG-CODE-013** Do not use `console.log`. Use an injected logger port. `console.error`, `console.warn` and `console.info` are allowed only in the composition root and CLI presentation code.
- **ENG-CODE-014** Throw only `Error` instances or subclasses (`useThrowOnlyError`).
- **ENG-CODE-015** No dead code: unused imports, variables, parameters and expressions are errors.
- **ENG-CODE-016** Use `satisfies` to check object shapes instead of type assertions.

## ENG-COMMENT: Comments and documentation

- **ENG-COMMENT-001** Avoid comments. Express intent through names, small functions and explicit types.
- **ENG-COMMENT-002** Write a comment only when the code cannot express the reason: a non-obvious constraint, a workaround for an external defect (with a link), or a regulatory or security rationale.
- **ENG-COMMENT-003** Do not write comments that restate the code, describe the current task, or reference a pull request or ticket.
- **ENG-COMMENT-004** Public contracts (exported types, ports and the public entry of a capability) SHOULD have a one-sentence description in TSDoc.
- **ENG-COMMENT-005** Every project MUST have a `README.md` (purpose, install, run, test, release) and a `docs/` folder for architecture decisions and specifications.
- **ENG-COMMENT-006** Architecture decisions are recorded as short Markdown records in `docs/decisions/` with a stable ID.

## ENG-TS: TypeScript

- **ENG-TS-001** Use TypeScript with `strict: true`.
- **ENG-TS-002** Base compiler options live in `config/tsconfig/tsconfig.base.json`. Every target extends it. The base enables at least: `strict`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `noPropertyAccessFromIndexSignature`, `noUncheckedSideEffectImports`, `isolatedModules`, `verbatimModuleSyntax` or `module` set to `NodeNext`, `erasableSyntaxOnly`, `forceConsistentCasingInFileNames`, `skipLibCheck: true`.
- **ENG-TS-003** Use one tsconfig per target: `tsconfig.src.json` (production code), `tsconfig.test.json` (tests), `tsconfig.node.json` (configuration and scripts), `tsconfig.e2e.json` (end-to-end tests). The root `tsconfig.json` extends the source target.
- **ENG-TS-004** Use `import type` for type-only imports (`useImportType`).
- **ENG-TS-005** Use `unknown` instead of `any`. The `any` type is forbidden in project code.
- **ENG-TS-006** Do not use type assertions (`as`, `<T>x`) for domain values. Narrow with type guards or validate with a schema. The only permitted assertion is at a schema-validated boundary, and it needs a rule-level suppression that names the reason.
- **ENG-TS-007** Validate every external input (CLI arguments, files, HTTP bodies, environment variables, tool arguments) with a runtime schema (for example Zod) at the boundary. Domain code receives typed values only.
- **ENG-TS-008** Prefer discriminated unions and exhaustive checks (`never`) over boolean flags and optional fields that encode states.
- **ENG-TS-009** Prefer `readonly` arrays and properties for data that is not mutated.
- **ENG-TS-010** Use `Array<T>` for complex element types and `T[]` for simple ones, enforced by `useConsistentArrayType` with the generic syntax chosen per project.
- **ENG-TS-011** Use `type` aliases for unions and object shapes; use `interface` only for extendable public contracts. Choose one style per file.
- **ENG-TS-012** Do not export interfaces or type aliases from logic files. Put them in `*.types.ts`, `*.model.ts`, `*.contracts.ts`, `*.state.ts` or `*.schema.ts`.
- **ENG-TS-013** Use `Symbol` or branded types for identifiers that must not mix (for example a snapshot identity and a plain string).

## ENG-IMPORT: Imports and aliases

- **ENG-IMPORT-001** Use package subpath imports (`"imports": { "#*": "./src/*" }` in `package.json`) or TypeScript path aliases (`@app/*`, `@shared/*`, `@testing/*`) for every cross-folder import. Use the same alias in code, tests, the build and the linter.
- **ENG-IMPORT-002** Relative imports deeper than one level (`../../`) are forbidden (enforced by a Biome GritQL plugin such as `no-deep-relative-imports.grit`).
- **ENG-IMPORT-003** Imports from `@testing/*` or `src/testing/` are allowed only in test files (ENG-TEST-005).
- **ENG-IMPORT-004** Imports are organized automatically by the formatter (`organizeImports: on`). Do not hand-sort them.
- **ENG-IMPORT-005** Vite and Vitest MUST resolve the same aliases as TypeScript. Use the `vite-tsconfig-paths` plugin or the `resolve.tsconfigPaths` option so no alias is duplicated.

## ENG-FORMAT: Formatting

- **ENG-FORMAT-001** Biome is the formatter. Its settings are: 2 spaces, `lf` line endings, 120 columns, single quotes in TypeScript, double quotes in JSX, semicolons always, trailing commas `es5`, arrow parentheses `asNeeded`, `bracketSpacing: true`, `quoteProperties: asNeeded`.
- **ENG-FORMAT-002** `.editorconfig` MUST agree with Biome (UTF-8, LF, final newline, trim trailing whitespace).
- **ENG-FORMAT-003** Formatting is never discussed in review. A file that is not formatted fails the `pre-commit` hook.
- **ENG-FORMAT-004** Markdown is formatted with `markdown-table-formatter` and checked with `markdownlint-cli2`.

## ENG-LINT: Linting

- **ENG-LINT-001** Two linters run together: Biome for formatting and most rules, and ESLint for rules Biome does not cover. Both run in `lint`, in `pre-commit` and in CI. Warnings fail the build (`--max-warnings 0`).
- **ENG-LINT-002** Biome MUST enable `recommended: true` and these rule groups as errors:
  - `complexity`: `noExcessiveCognitiveComplexity` (max 20), `noUselessConstructor`, `noUselessStringConcat`.
  - `correctness`: `noUnusedImports`, `noUnusedVariables`.
  - `style`: `noCommonJs`, `noNestedTernary`, `useConsistentArrayType`, `useImportType`, `useThrowOnlyError`, `useConsistentBuiltinInstantiation`, `useConsistentTypeDefinitions`, `useNamingConvention` (see ENG-NAME-005).
  - `suspicious`: `noConsole` (allow `error`, `warn`, `info`), `noUnusedExpressions`.
- **ENG-LINT-003** ESLint MUST enforce what Biome does not cover:
  - file and folder names (`eslint-plugin-check-file`): kebab-case, no `index` files, tests inside `__test__/`;
  - function size, depth and nested callbacks (ENG-CODE-001 to ENG-CODE-003);
  - forbidden syntax through `no-restricted-syntax`: `as` assertions, `switch`, exported interfaces or type aliases from logic files;
  - `func-style` (expression style), `prefer-arrow-callback`, `no-plusplus`, `padding-line-between-statements`;
  - hexagonal boundaries (ENG-ARCH-004);
  - test-only imports (`vitest` globals and `@testing/*`).
- **ENG-LINT-004** ESLint MUST run with `--report-unused-disable-directives`. Every suppression comment needs a reason and is reviewed.
- **ENG-LINT-005** Custom project checks (for example architecture conventions, mock placement, vendor names, banned terms) live in `scripts/`, are named `check-<rule>.mjs`, and run as `lint:<rule>` scripts that `lint` aggregates.
- **ENG-LINT-006** Markdown is linted with `markdownlint-cli2`. Rules that conflict with the formatter are disabled explicitly (for example line length, `MD013`).

## ENG-TEST: Testing

- **ENG-TEST-001** Unit tests live in `__test__/` next to the unit they test. The test file name is `<unit>.test.ts`. A reader must see at a glance which units have tests.
- **ENG-TEST-002** Coverage thresholds are 100% for statements, branches, functions and lines on `domain/`, `application/` and `infrastructure/`. Types-only files (ENG-NAME-002) and composition-root files are excluded explicitly in the configuration, not by comments.
- **ENG-TEST-003** Each unit test covers only its own unit. Collaborators are replaced with test doubles. A test MUST NOT exercise two units at once unless it is an integration test.
- **ENG-TEST-004** Test doubles, fixtures and factories live in `src/testing/mocks/` and `src/testing/fixtures/`. Doubles are created with factory functions that accept partial overrides.
- **ENG-TEST-005** Test doubles and fixtures are imported only from test files (`*.test.ts`). The `check-mocks-test-only` check fails otherwise.
- **ENG-TEST-006** Use Vitest for all tests. Vitest globals are enabled, so test files do not import `describe`, `it` or `expect` from `vitest`.
- **ENG-TEST-007** Use `@testing-library/*` only where a user interface exists. Query by role, label and text, never by implementation class names.
- **ENG-TEST-008** Test names state the behavior in one sentence, in the form `<does something> when <condition>`.
- **ENG-TEST-009** Each test has one reason to fail. Assert every observable effect of the behavior (return value, errors, persisted state, emitted events).
- **ENG-TEST-010** Tests MUST be deterministic. Inject clocks, random sources and identifiers. Do not use real time, real randomness or the network in unit tests.
- **ENG-TEST-011** The test pyramid is: many unit tests (fast, isolated), fewer integration tests (real file system or git in temporary directories, adapters against real dependencies), few end-to-end tests (the public interface through a real client, for example an MCP client over stdio and HTTP).
- **ENG-TEST-012** Property-based tests (for example `fast-check`) are used for parsers, serializers and invariants.
- **ENG-TEST-013** Mutation testing (for example Stryker) runs on `domain/`. Surviving mutants are fixed by better assertions, not by excluding files.
- **ENG-TEST-014** Test configuration sets `clearMocks`, `mockReset` and `restoreMocks` to `true`, so no test depends on another.
- **ENG-TEST-015** Unit tests run in a `node` environment unless the unit uses a browser API. A `happy-dom` or `jsdom` environment is used only in UI projects.
- **ENG-TEST-016** Timeouts are explicit in the configuration. A test that needs a longer timeout states why.
- **ENG-TEST-017** Every bug fix starts with a failing test that reproduces the bug, then the fix, then the test passes.
- **ENG-TEST-018** Scratch state (temporary directories, caches) is created under the operating system temporary directory with a unique name and removed after use.

## ENG-CONFIG: Build and aliases configuration

- **ENG-CONFIG-001** Vite (or the project's bundler) reads the shared base from `config/vite/`. Vitest reads `config/vite/vitest.config.base.ts` through `mergeConfig`.
- **ENG-CONFIG-002** Build output goes to `dist/`. The package is built with a bundler that emits JavaScript and declaration files (for example `tsdown`), with the same aliases as TypeScript.
- **ENG-CONFIG-003** Each published package exposes a `bin` entry with a shebang, an explicit `files` list, and `exports` for its public entry.

## ENG-GIT: Commits, branches, hooks

- **ENG-GIT-001** Commit messages follow Conventional Commits (`feat`, `fix`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`, `perf`, `revert`), enforced by commitlint in the `commit-msg` hook.
- **ENG-GIT-002** Work happens on feature branches. Direct commits to the default branch are not allowed.
- **ENG-GIT-003** Commits are small and reviewable: one behavior with its tests and docs together, about 400 changed lines at most unless a reason is written in the commit body.
- **ENG-GIT-004** Husky runs hooks from `prepare`:
  - `pre-commit`: `lint-staged` (format, lint, markdown, and related unit tests), then `check-types`.
  - `commit-msg`: commitlint.
  - `pre-push`: the full test suite with coverage, and `pnpm audit`.
- **ENG-GIT-005** `lint-staged` runs in this order per file type: markdown (`markdown-table-formatter`, `markdownlint-cli2 --fix`), JSON and TypeScript (`biome check --write`), TypeScript and JavaScript (`eslint --fix --max-warnings 0`), and tests related to the staged source files.
- **ENG-GIT-006** Hooks never skip checks. `--no-verify` is not used to land a commit.

## ENG-RELEASE: Versioning, changelog and distribution

- **ENG-RELEASE-001** Versions follow Semantic Versioning 2.0.0. Breaking changes bump the major version, features the minor version, fixes the patch version.
- **ENG-RELEASE-002** Each release is a Git tag `vX.Y.Z`.
- **ENG-RELEASE-003** `CHANGELOG.md` is generated from Conventional Commits by a release tool (for example release-please), and the release PR is reviewed before merge.
- **ENG-RELEASE-004** The package can run without installation through `npx <package>` and `pnpm dlx <package>`. Verify this in CI with a packed tarball.
- **ENG-RELEASE-005** Publishing runs only from CI with provenance enabled. Local publishing is not allowed.
- **ENG-RELEASE-006** The `files` field in `package.json` is explicit, so no source, tests or secrets reach the tarball.

## ENG-SEC: Security

- **ENG-SEC-001** Validate all external input at the boundary (ENG-TS-007). Never trust file paths, URLs, command arguments or environment values without validation.
- **ENG-SEC-002** Never run external programs with a shell. Pass arguments as arrays. Do not interpolate user input into commands, SQL or HTML.
- **ENG-SEC-003** Resolve and confine file paths to an allowed root before reading or writing. Reject symbolic links that leave the root.
- **ENG-SEC-004** Never log secrets, tokens, cookies, credentials or full request bodies. Redact before logging.
- **ENG-SEC-005** Secrets come from the environment or a secret store. The repository never contains them; `.env.example` lists the variable names with placeholders.
- **ENG-SEC-006** Use `pnpm audit` in `pre-push` and CI. Vulnerabilities at high or critical severity block the merge.
- **ENG-SEC-007** Check the published tarball for banned terms and secrets before release (for example with a hash list in `ci/`, never with the plain terms).
- **ENG-SEC-008** Dependencies are reviewed before adoption: maintenance activity, install scripts, transitive count. Install scripts stay disabled by default (ENG-PKG-007).
- **ENG-SEC-009** Errors shown to users or clients never expose stack traces, file system paths or internal identifiers.
- **ENG-SEC-010** Use least privilege: the process requests only the file, network and environment access it uses.

## ENG-QUALITY: Quality lenses (RDD)

Every change MUST be written to meet these four lenses from the first commit. Reviewers check them in this order.

- **ENG-QUALITY-001 Risk.** Consider security, data exposure, privilege boundaries and dependency risk (ENG-SEC rules).
- **ENG-QUALITY-002 Resilience.** Consider failures: timeouts, retries with backoff where appropriate, partial writes, concurrency, cancellation and clean shutdown.
- **ENG-QUALITY-003 Readability.** Consider naming (ENG-NAME), function and file size (ENG-CODE), absence of comments (ENG-COMMENT), and whether a new reader understands the change without help.
- **ENG-QUALITY-004 Reliability.** Consider behavior-first tests (ENG-TEST), coverage of edge cases, deterministic results and no regression in existing behavior.

## ENG-DELIVERY: Definition of done

A change is done only when all of these are true:

1. Biome, ESLint, Markdown lint, type checking and the custom checks pass with zero warnings.
2. Tests pass, coverage thresholds (ENG-TEST-002) are met, and every bug fix has a reproducing test.
3. The build succeeds and the packed package runs through `npx` or `pnpm dlx` when the change affects distribution.
4. Documentation and help text are updated when a command, option, message or contract changes.
5. The commit message follows Conventional Commits and the four quality lenses (ENG-QUALITY) were considered.

## Tooling reference

| Concern | Tool | Config location |
|---|---|---|
| Package manager | pnpm (via corepack) | `package.json` `packageManager`, `.npmrc` |
| Formatter and linter | Biome | `config/biome/biome.json` |
| Additional linter | ESLint with `check-file`, hexagonal plugin | `config/eslint/eslint.config.mjs`, `config/tools/` |
| Markdown | markdownlint-cli2, markdown-table-formatter | `.markdownlint-cli2.jsonc` |
| Types | TypeScript (strict) | `config/tsconfig/` |
| Unit and integration tests | Vitest, coverage v8, Testing Library (UI only) | `config/vite/vitest.config.base.ts` |
| Mutation tests | Stryker | `stryker.config.mjs` |
| End-to-end tests | Playwright or an SDK client over the public interface | `config/vite/` or `e2e/` |
| Hooks | Husky, lint-staged, commitlint | `.husky/`, `.lintstagedrc.json`, `commitlint.config.mjs` |
| Build | Vite or tsdown | `config/vite/` |
| Releases | release-please, Semantic Versioning, `CHANGELOG.md` | `release-please-config.json` |

## Decisions still open for each project

- Maximum file length: this document sets 300 (SHOULD) and 400 (MUST). A project may change them in `config/` with a recorded reason.
- Choice of Zod or another schema library for boundary validation.
- Whether the project is a single package or a pnpm workspace (ENG-PKG-005).
