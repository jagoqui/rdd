import { join } from 'node:path';

import { readCandidateChanges } from '#assessment/application/read-candidate-changes/read-candidate-changes.ts';
import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath, createAssessmentPorts } from '#compose-assessment.ts';
import { createStateStore } from '#compose-state-store.ts';
import type { RecoverPorts } from '#review-recover/application/ports/recover-ports.port.ts';
import { correctionBudget } from '#review-start/domain/correction-budget/correction-budget/correction-budget.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

// Composition root for `recover`: the state store (whose `createSuccessor` takes `v2/LOCK` itself), the candidate source
// that resolves the successor's target the way `start` does, and the tree reader that counts its changed lines. Like
// repair it is maintenance sanctioned apart from the mode switch, so there is no mode port.
export const createRecoverPorts = async (requested: ReviewPortsOptions): Promise<RecoverPorts> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const layout = await createRepositoryPorts({ fs: requested.fs }).layoutReader.discover(worktree, []);
  const reviewTransactionsDir = join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions');
  const store = createStateStore({ ...requested, worktree }, reviewTransactionsDir);
  const assessment = await createAssessmentPorts(requested.fs, worktree, {
    env: requested.env,
    homeDir: requested.homeDir,
  });
  return {
    repository: layout.worktree,
    store: {
      read: store.read,
      createSuccessor: store.createSuccessor,
    },
    candidates: assessment.candidates,
    lines: {
      count: async ({ baseTree, candidateTree }) =>
        (await readCandidateChanges(assessment.objects, baseTree, candidateTree)).reduce(
          (sum, { stat }) => sum + stat.additions + stat.deletions,
          0,
        ),
    },
    budget: { forLines: correctionBudget },
    clock: requested.clock,
  };
};
