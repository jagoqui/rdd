import { join } from 'node:path';

import { createTerminalConsumptionRecorder } from '#assessment/infrastructure/terminal-consumption-recorder/terminal-consumption-recorder.adapter.ts';
import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import { createStateStore } from '#compose-state-store.ts';
import type {
  AcknowledgePorts,
  CorrectedCandidateReader,
} from '#review-acknowledge/application/ports/acknowledge-ports.port.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { freezeFixDiff } from '#snapshot/application/freeze-fix-diff/freeze-fix-diff.use-case.ts';
import type { FreezePorts } from '#snapshot/application/ports/freeze-ports.port.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

// Maps the frozen fix-diff to the current-changes identity `assess` computes for the same corrected worktree; a worktree
// that moved on since the correction is not the corrected candidate and yields no extra identity.
const createCorrectedCandidateReader = (ports: FreezePorts): CorrectedCandidateReader => ({
  currentIdentity: async ({ worktree, baseTree, snapshot }) => {
    try {
      const fixDiff = await freezeFixDiff(ports, { worktree, baseTree });
      const current = await freezeCurrentChanges(ports, { worktree });
      return fixDiff.identity === snapshot && fixDiff.candidateTree === current.candidateTree
        ? current.identity
        : undefined;
    } catch {
      return undefined;
    }
  },
});

// Composition root for the burn: it joins the review-state store with the terminal consumption facts `assess` reads.
export const createAcknowledgePorts = async (requested: ReviewPortsOptions): Promise<AcknowledgePorts> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const repository = createRepositoryPorts({ fs: requested.fs });
  const layout = await repository.layoutReader.discover(worktree, []);
  const reviewTransactionsDir = join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions');
  return {
    store: createStateStore({ ...requested, worktree }, reviewTransactionsDir),
    consumption: createTerminalConsumptionRecorder({
      fs: requested.fs,
      reviewTransactionsDir,
    }),
    corrected: createCorrectedCandidateReader(repository),
  };
};
