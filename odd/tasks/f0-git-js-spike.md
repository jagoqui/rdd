# F0 · Git-in-JS spike

Objective: prove that a pure-JS git layer (no `git` binary) freezes a current-changes candidate and computes the snapshot identity with trees identical to `git write-tree`, locally and over a simulated high-latency FS.
Branch: `feat/f0-git-js-spike` · Delivery: `ask-on-risk` · Runner: `node --test` (Node 24 native type stripping) · Forecast: ~1 400 authored lines.

## Specs

- **S1** (PRD §16, F0 row, verbatim): "Git en JS: congelar un candidato con índice temporal y calcular la identidad, local y sobre un FS remoto simulado con latencia". Exit: "Árbol idéntico al de `git write-tree` en 5 repositorios de prueba; medición de latencia".
- **S2** (Q05): "Git en JS en ambos modos". One code path over an injectable FS, never the `git` binary at runtime (tests may use it as oracle only).
- **S3** (Q06): "Almacén privado bajo `<ns>/`". New objects go to `<git-common-dir>/rdd/objects`; repository objects are read-only; no file outside `<ns>/` is modified (PRD I1: the real index is never written).
- **S4** (Q08 adjusted proposal): own index reader for v2, v3 and v4; uppercase extensions are optional and ignored, lowercase ones are mandatory and rejected (`link`, `sdir`); supported: linked worktrees (`gitdir:` + `commondir`), submodules as gitlinks, `core.autocrlf` and attributes `text`, `eol`, `-text`, `binary`; `repository_feature_unsupported` naming the feature for skip-worktree entries, mandatory extensions and attributes `filter=`, `ident`, `working-tree-encoding`, applied only to paths that change; never run external programs.
- **S5** (PRD I2 + reference `snapshot.go`): identity = `sha256:` over domain tag `rdd.review-snapshot/v3\0` then length-prefixed `kind`, `base_tree`, `candidate_tree`, `paths_digest`; `paths_digest` = `sha256:` over `rdd.paths/v1\0` then length-prefixed sorted changed paths (`diff-tree -r --no-renames --ignore-submodules=none` semantics). Base tree = `HEAD^{tree}`, or the empty tree on an unborn branch.
- **S6** (Q11, measurement only, not a gate in F0): latency figures for the reference-size repository (`assets/gentle-ai` copied to scratch, 30 synthetic changes) in three FS configurations: all local, reads local + `<ns>` writes remote (gateway mirror model), all remote.

## Tasks

| ID | Specs | Route | Status | Evidence |
|---|---|---|---|---|
| T1 | S2 | inline | done `49fa1a9` | pnpm 12.26.0 via corepack, `isomorphic-git` 1.45.1, TypeScript 7.0.2, `@types/node` 24; lockfile passed pnpm supply-chain policy; no dependency build scripts; `tsc --noEmit` clean |
| T2 | S1, S3, S4, S5 | inline | done | RED observed: `ERR_MODULE_NOT_FOUND` for the 3 suites before any `src/` existed |
| T3 | S4 | inline | done `6093ac7` | GREEN: `test/git/index-reader.test.ts` 7/7 (v2, v3, v4 vs `git ls-files -s`; TREE/UNTR ignored; `link`, `sdir` refused) |
| T4 | S2, S3, S4 | inline | done `55d366c` | Covered by the oracle suite (worktree, CRLF/attributes, private store as alternate) |
| T5 | S1, S5 | inline | done `3700820` | GREEN: `test/git/freeze-oracle.test.ts` 22/22 (15 + 7 verifier probes); full suite 32/32 |
| T7 | S1, S3, S4 | inline | done `3700820` | Verifier correction (L7): RED P2, P3, namespace → GREEN |
| T6 | S1, S6 | inline | done | `node spikes/f0/bench.ts`, results in L5 |

## Log

- **L1** (2026-12-05, user): "empecemos con fase F0" — then, after the preflight notice: "dale no importa empieza con F0".
- **L2** (2026-12-05): Decision (implementation detail, no product impact): the temporary index is kept in memory instead of a temp file; Q08 said "el índice temporal se escribe en v2" only because isomorphic-git would build the tree from it. Building trees ourselves removes every write outside `<ns>/` (stricter S3). A v2 serializer is deferred until a consumer needs it.
- **L3** (2026-12-05): Reference algorithm read from `assets/gentle-ai/internal/reviewtransaction/snapshot.go` (`buildCurrentChanges`, `snapshotIdentityForProjection`, `digestPaths`, `writeLengthPrefixed`).
- **L4** (2026-12-05): git behavior probed on 2.56.1 before coding: a gitlink whose path is gone is dropped by `add -u`, an uninitialized (empty) gitlink dir is kept, and a deleted `add -N` entry is dropped. A populated submodule moves the gitlink to its HEAD (covered by repo 1).
- **L5** (2026-12-05): Benchmark: copy of `assets/gentle-ai` (2 901 tracked files), 30 synthetic edits, 5 ms per remote call, 5 runs. Figures re-measured after the L7 correction (the leading-directory check adds 248 remote calls in `remote-fs`). In every configuration the candidate tree equals the oracle `5f7a8403…` (30 paths) and the identity is the same.

  | config | index stat | p50 ms | p95 ms | remote calls | rehashed | objects written |
  |---|---|---|---|---|---|---|
  | local | fresh | 546 | 631 | 0 | 30 | 63 |
  | gateway-mirror | fresh | 499 | 517 | 160 | 30 | 63 |
  | remote-fs | fresh | 1059 | 1082 | 3556 | 30 | 63 |
  | local | stale | 962 | 1007 | 0 | 2901 | 63 |
  | gateway-mirror | stale | 1090 | 1181 | 160 | 2901 | 63 |
  | remote-fs | stale | 1517 | 1633 | 6643 | 2901 | 63 |

  Every case is far below the START budgets (Q11: 10 s local, 20 s gateway). Findings for F1:
  1. About 377 ms of the local ~550–610 ms is isomorphic-git loading the whole 98 MB packfile into memory on the first object read (measured: first object 377 ms, next 2.2 ms). A random-access pack reader (`.idx` lookup plus positioned reads) would remove that time and the memory.
  2. In the gateway, the mirror's inodes and ctimes never match the user's index, so every entry is rehashed ("stale"): +~430 ms here. Optional: compare only mtime and size on the mirror, as `core.checkStat=minimal` does, if the mirror keeps mtimes.
  3. Write-back cost is about 160 calls (63 objects, each an existence check plus an atomic write). Batching the writes in the write-back channel would cut that to one round trip; this is a requirement for the Q30 protocol issue.
- **L6** (2026-12-05) Known gaps, left out of F0 on purpose: `core.attributesFile`, custom `[attr]` macros, config `include`/`includeIf`, repository `objects/info/alternates`, `core.checkStat=minimal`, and `extensions.objectFormat=sha256` (refused with `object-format`). Filter, ident and encoding refusals apply to entries whose stat changed, not only to paths in the final diff (conservative: content cannot be rehashed without running the filter).
- **L7** (2026-12-05): Independent verifier (risk item 5, dependencies): S2, S3, S5, S6 and the dependencies pass (all licenses MIT, ISC, Apache-2.0, Zlib or BSD-3-Clause; no install scripts). S1 and S4 were partial because of two blockers, now fixed in one correction batch. The recheck was limited to the blockers, and their probes are now regression tests.
  1. P2: a directory replaced by a symlink was read through the link. A tracked file under a symlinked directory was hashed from the target, possibly outside the worktree. The freeze now checks every leading directory (git's `has_symlink_leading_path`) and treats such paths as deleted.
  2. P3: a tracked file replaced by a nested repository was dropped. It now becomes a gitlink when the repository's HEAD resolves (git's `check_removed`).
  3. Non-blocking: `namespace` now has to be a single safe path segment.
  4. Non-blocking, carried to F1: global and system git config are read only when the caller passes them (`globalConfigPaths`). F1 must resolve them, or the tree differs when `core.autocrlf` lives in the global config.
  Probes P1, P4, P5 and P7 already matched and were added as regression tests.
- **L8** (2026-12-05, user): delivery strategy for the chain: "feature-branch-chain". Slices are committed on `feat/f0-git-js-spike`; pushing and opening PRs are still the user's call.

  | Slice | Content | Commit |
  |---|---|---|
  | 1 | toolchain and dependencies | `49fa1a9` |
  | 2 | index reader, identity, test fixture | `6093ac7` |
  | 3 | FS port and adapters, config, repository, attributes, EOL | `55d366c` |
  | 4 | object store, freeze, oracle tests | `3700820` |
  | 5 | benchmark and feature log | the `docs: add F0 latency benchmark and feature log` commit |

- **L9** (2026-12-05, user): "haz push y abre las PRs". Feature branch chain on GitHub: tracker `feat/f0-git-js-spike` (one empty tracker commit on top of `main`) → #1 (draft, do not merge, into `main`). Children, each based on the previous one: #2 `f0/01-toolchain` (`49fa1a9`, 46 lines plus a ~780-line generated lockfile), #3 `f0/02-index-identity` (`6093ac7`, 575), #4 `f0/03-fs-attributes-eol` (`55d366c`, 653), #5 `f0/04-freeze` (`3700820`, 962), #6 `f0/05-bench-docs` (`516e402` + this log, 175). #3, #4 and #5 exceed 400 lines after one honest slicing pass; each PR asks for `size:exception`.
- **Next step:** review and merge #2 → #6 in order into the tracker, then merge #1 into `main`. Then F1. Carry to F1: the random-access pack reader, resolving global and system config, and the write-back batch requirement for Q30.
