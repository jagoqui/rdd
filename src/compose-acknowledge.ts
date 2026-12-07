import { join } from 'node:path';

import { createTerminalConsumptionRecorder } from '#assessment/infrastructure/terminal-consumption-recorder/terminal-consumption-recorder.adapter.ts';
import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import { createStateStore } from '#compose-state-store.ts';
import type { AcknowledgePorts } from '#review-acknowledge/application/ports/acknowledge-ports.port.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

// Composition root for the burn: it joins the review-state store with the terminal consumption facts `assess` reads.
export const createAcknowledgePorts = async (requested: ReviewPortsOptions): Promise<AcknowledgePorts> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const layout = await createRepositoryPorts({ fs: requested.fs }).layoutReader.discover(worktree, []);
  const reviewTransactionsDir = join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions');
  return {
    store: createStateStore({ ...requested, worktree }, reviewTransactionsDir),
    consumption: createTerminalConsumptionRecorder({
      fs: requested.fs,
      reviewTransactionsDir,
      repositoryRoot: layout.worktree,
    }),
  };
};
