import { mapLimit } from '#shared/application/map-limit/map-limit.ts';
import { isDefined } from '#shared/domain/is-defined/is-defined.ts';
import { diffTrees } from '#snapshot/application/diff-trees/diff-trees.ts';
import type { TreeDiff } from '#snapshot/application/diff-trees/tree-diff.model.ts';
import {
  DEFAULT_CONCURRENCY,
  DEFAULT_NAMESPACE,
} from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import type {
  FreezeRequest,
  FreezeResult,
} from '#snapshot/application/freeze-current-changes/freeze-current-changes.model.ts';
import { createLeadingDirectoryCheck } from '#snapshot/application/leading-directory-check/leading-directory-check.ts';
import { loadIndex } from '#snapshot/application/load-index/load-index.ts';
import { persistObjects } from '#snapshot/application/persist-objects/persist-objects.ts';
import type { FreezePorts } from '#snapshot/application/ports/freeze-ports.port.ts';
import { readCommitTree } from '#snapshot/application/read-commit-tree/read-commit-tree.ts';
import { hashUntracked } from '#snapshot/application/refresh-entry/hash-untracked/hash-untracked.ts';
import type { RefreshContext } from '#snapshot/application/refresh-entry/refresh-context.model.ts';
import { refreshEntryGroup } from '#snapshot/application/refresh-entry/refresh-entry-group/refresh-entry-group.ts';
import { resolveHeadCommit } from '#snapshot/application/resolve-head-commit/resolve-head-commit.ts';
import { compareBytes } from '#snapshot/domain/bytes/compare-bytes/compare-bytes.ts';
import { buildTree } from '#snapshot/domain/candidate-tree/build-tree/build-tree.ts';
import { changedSkipWorktreePaths } from '#snapshot/domain/candidate-tree/changed-skip-worktree-paths/changed-skip-worktree-paths.ts';
import { stagedCandidate } from '#snapshot/domain/candidate-tree/staged-candidate/staged-candidate.ts';
import { readCheckinSettings } from '#snapshot/domain/git-config/read-checkin-settings/read-checkin-settings.ts';
import { groupByPath } from '#snapshot/domain/git-index/group-by-path/group-by-path.ts';
import { EMPTY_TREE } from '#snapshot/domain/git-object/git-object.constants.ts';
import { CURRENT_CHANGES_KIND } from '#snapshot/domain/identity/identity.constants.ts';
import { pathsDigest } from '#snapshot/domain/identity/paths-digest/paths-digest.ts';
import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';
import { assertSafeNamespace } from '#snapshot/domain/namespace/assert-safe-namespace/assert-safe-namespace.ts';
import { createRefusalCollector } from '#snapshot/domain/refusal/refusal-collector/refusal-collector.ts';

// Freezes the current-changes candidate like `GIT_INDEX_FILE=<copy> git add -u -- . && git write-tree`,
// without the git binary and without writing outside `<common-dir>/<ns>/` (feature log F0 L2).
export const freezeCurrentChanges = async (ports: FreezePorts, request: FreezeRequest): Promise<FreezeResult> => {
  const namespace = request.namespace ?? DEFAULT_NAMESPACE;
  assertSafeNamespace(namespace);
  const concurrency = request.concurrency ?? DEFAULT_CONCURRENCY;
  const layout = await ports.layoutReader.discover(request.worktree, request.globalConfigPaths ?? []);
  const objects = ports.openObjectDatabase(layout.commonDir, namespace);
  const headCommit = await resolveHeadCommit(ports.fs, objects, layout.gitDir, layout.commonDir);
  const baseTree = headCommit === undefined ? EMPTY_TREE : await readCommitTree(objects, headCommit);
  const index = await loadIndex(ports.fs, layout.gitDir);
  const context: RefreshContext = {
    fs: ports.fs,
    worktree: layout.worktree,
    objects,
    attributes: ports.openAttributesReader(layout),
    layoutReader: ports.layoutReader,
    settings: readCheckinSettings(layout.config),
    indexStat: index.stat,
    refusals: createRefusalCollector(),
    pendingBlobs: [],
    counters: { rehashed: 0 },
    leadingDirectoriesAreReal: createLeadingDirectoryCheck(ports.fs, layout.worktree),
  };
  const staged = request.projection === 'staged';
  // The staged projection freezes the index blobs as they are and never reads the worktree.
  const tracked = staged
    ? stagedCandidate(groupByPath(index.entries), context.refusals)
    : (await mapLimit(groupByPath(index.entries), concurrency, (group) => refreshEntryGroup(context, group))).filter(
        isDefined,
      );
  const untracked = staged
    ? []
    : (await mapLimit(request.intendedUntracked ?? [], concurrency, (path) => hashUntracked(context, path))).filter(
        isDefined,
      );
  const candidate = [...tracked, ...untracked];
  const built = buildTree(candidate);
  const diff: TreeDiff = { changed: [], treesToWrite: new Set() };
  await diffTrees({ objects, built: built.trees }, baseTree, built.oid, '', diff);
  const paths = diff.changed.sort(compareBytes);
  for (const path of staged ? [] : changedSkipWorktreePaths(candidate, paths)) {
    context.refusals.refuse('skip-worktree', path);
  }
  context.refusals.throwFirst();
  const trees = [...built.trees]
    .filter(([oid]) => diff.treesToWrite.has(oid))
    .map(([oid, content]) => ({ oid, content }));
  const objectsWritten = await persistObjects(objects, context.pendingBlobs, trees, concurrency);
  const digest = pathsDigest(paths);
  return {
    kind: CURRENT_CHANGES_KIND,
    baseTree,
    candidateTree: built.oid,
    paths,
    pathsDigest: digest,
    ...(staged ? { projection: 'staged' as const } : {}),
    identity: snapshotIdentity({
      kind: CURRENT_CHANGES_KIND,
      ...(staged ? { projection: 'staged' as const } : {}),
      baseTree,
      candidateTree: built.oid,
      pathsDigest: digest,
    }),
    stats: { entries: candidate.length, rehashed: context.counters.rehashed, objectsWritten },
  };
};
