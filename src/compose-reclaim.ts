import { join } from 'node:path';

import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import { createLock } from '#compose-state-store.ts';
import type { ReclaimPorts } from '#review-reclaim/application/ports/reclaim-ports.port.ts';
import { createFsResidueStore } from '#review-reclaim/infrastructure/fs-residue-store/fs-residue-store.adapter.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

// Composition root for `reclaim`: the same `v2/LOCK` every store writer takes, so it never moves a directory mid-write.
export const createReclaimPorts = async (requested: ReviewPortsOptions): Promise<ReclaimPorts> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const layout = await createRepositoryPorts({ fs: requested.fs }).layoutReader.discover(worktree, []);
  const reviewTransactionsDir = join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions');
  return {
    lock: createLock(requested, join(reviewTransactionsDir, 'v2', 'LOCK')),
    residue: createFsResidueStore({ fs: requested.fs, reviewTransactionsDir }),
    clock: requested.clock,
  };
};
