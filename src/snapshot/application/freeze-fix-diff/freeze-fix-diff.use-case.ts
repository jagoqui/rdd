import { diffTrees } from '#snapshot/application/diff-trees/diff-trees.ts';
import type { TreeDiff } from '#snapshot/application/diff-trees/tree-diff.model.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import type { FreezeResult } from '#snapshot/application/freeze-current-changes/freeze-current-changes.model.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import type { FreezeFixDiffRequest } from '#snapshot/application/freeze-fix-diff/freeze-fix-diff.model.ts';
import type { FreezePorts } from '#snapshot/application/ports/freeze-ports.port.ts';
import { compareBytes } from '#snapshot/domain/bytes/compare-bytes/compare-bytes.ts';
import { FIX_DIFF_KIND } from '#snapshot/domain/identity/identity.constants.ts';
import { pathsDigest } from '#snapshot/domain/identity/paths-digest/paths-digest.ts';
import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';

export const freezeFixDiff = async (ports: FreezePorts, request: FreezeFixDiffRequest): Promise<FreezeResult> => {
  const { baseTree, ...freezeRequest } = request;
  const corrected = await freezeCurrentChanges(ports, freezeRequest);
  const layout = await ports.layoutReader.discover(request.worktree, request.globalConfigPaths ?? []);
  const objects = ports.openObjectDatabase(layout.commonDir, request.namespace ?? DEFAULT_NAMESPACE);
  const diff: TreeDiff = { changed: [], treesToWrite: new Set() };
  await diffTrees({ objects, built: new Map() }, baseTree, corrected.candidateTree, '', diff);
  const paths = diff.changed.sort(compareBytes);
  const digest = pathsDigest(paths);
  const staged = corrected.projection === 'staged';
  return {
    kind: FIX_DIFF_KIND,
    ...(staged ? { projection: 'staged' as const } : {}),
    baseTree,
    candidateTree: corrected.candidateTree,
    paths,
    pathsDigest: digest,
    identity: snapshotIdentity({
      kind: FIX_DIFF_KIND,
      ...(staged ? { projection: 'staged' as const } : {}),
      baseTree,
      candidateTree: corrected.candidateTree,
      pathsDigest: digest,
    }),
    stats: corrected.stats,
  };
};
