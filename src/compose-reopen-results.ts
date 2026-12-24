import { join } from 'node:path';

import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import { createStateStore } from '#compose-state-store.ts';
import type { ReopenPorts } from '#review-reopen-results/application/ports/reopen-ports.port.ts';
import type { ReviewState } from '#review-state/domain/review-state/review-state.model.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

// Composition root for `reopen-results`: maintenance sanctioned apart from the mode switch, so there is no mode port.
export const createReopenResultsPorts = async (requested: ReviewPortsOptions): Promise<ReopenPorts<ReviewState>> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const layout = await createRepositoryPorts({ fs: requested.fs }).layoutReader.discover(worktree, []);
  const reviewTransactionsDir = join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions');
  const { read, replace } = createStateStore({ ...requested, worktree }, reviewTransactionsDir);
  return { store: { read, replace }, clock: requested.clock };
};
