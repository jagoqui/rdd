import { join } from 'node:path';

import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import { createStateStore } from '#compose-state-store.ts';
import type { AbandonPorts } from '#review-abandon/application/ports/abandon-ports.port.ts';
import { createTerminalAbandonmentRecorder } from '#review-abandon/infrastructure/terminal-abandonment-recorder/terminal-abandonment-recorder.adapter.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

// Composition root for `abandon`: sanctioned separately from the mode switch (RF-M3), so there is no mode port.
export const createAbandonPorts = async (requested: ReviewPortsOptions): Promise<AbandonPorts> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const layout = await createRepositoryPorts({ fs: requested.fs }).layoutReader.discover(worktree, []);
  const reviewTransactionsDir = join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions');
  return {
    store: createStateStore({ ...requested, worktree }, reviewTransactionsDir),
    terminal: createTerminalAbandonmentRecorder({ fs: requested.fs, reviewTransactionsDir }),
    clock: requested.clock,
  };
};
