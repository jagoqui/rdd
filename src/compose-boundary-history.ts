import type { BoundaryHistory } from '#assessment/application/ports/boundary-history.port.ts';
import type { ConsumptionStore } from '#assessment/application/ports/consumption-store.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { listFirstParentTrees } from '#snapshot/application/list-first-parent-trees/list-first-parent-trees.ts';
import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import { resolveHeadCommit } from '#snapshot/application/resolve-head-commit/resolve-head-commit.ts';
import { BASE_DIFF_KIND, BASE_WORKSPACE_OVERLAY_KIND } from '#snapshot/domain/identity/identity.constants.ts';
import { pathsDigest } from '#snapshot/domain/identity/paths-digest/paths-digest.ts';
import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';

interface BaseDiffRange {
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly paths: ReadonlyArray<string>;
}

// The one derivation of a base-diff identity: START freezes it and the boundary walk re-derives it to find the burn.
export const baseDiffIdentity = ({ baseTree, candidateTree, paths }: BaseDiffRange) => {
  const changedPathsDigest = pathsDigest(paths);
  return {
    identity: snapshotIdentity({ kind: BASE_DIFF_KIND, baseTree, candidateTree, pathsDigest: changedPathsDigest }),
    pathsDigest: changedPathsDigest,
  };
};

// The overlay identity differs from a base-diff one over the same trees: the live worktree is part of what was reviewed.
export const overlayIdentity = ({ baseTree, candidateTree, paths }: BaseDiffRange) => {
  const changedPathsDigest = pathsDigest(paths);
  return {
    identity: snapshotIdentity({
      kind: BASE_WORKSPACE_OVERLAY_KIND,
      baseTree,
      candidateTree,
      pathsDigest: changedPathsDigest,
    }),
    pathsDigest: changedPathsDigest,
  };
};

interface BoundaryHistoryOptions {
  readonly fs: RepositoryFs;
  readonly objects: ObjectDatabase;
  readonly gitDir: string;
  readonly commonDir: string;
  readonly consumption: ConsumptionStore;
}

export const createBoundaryHistory = ({
  fs,
  objects,
  gitDir,
  commonDir,
  consumption,
}: BoundaryHistoryOptions): BoundaryHistory => ({
  ancestorTrees: async (limit) => {
    const head = await resolveHeadCommit(fs, objects, gitDir, commonDir);
    return head === undefined ? [] : listFirstParentTrees(objects, head, limit);
  },
  isRangeConsumed: (range) => consumption.isConsumed(baseDiffIdentity(range).identity),
});
