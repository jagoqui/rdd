import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import { authorizeModeOperation } from '#mode/application/authorize-mode-operation/authorize-mode-operation.use-case.ts';
import { createLocalModePorts } from '#mode/infrastructure/local-mode-ports/create-local-mode-ports.ts';
import type { ValidatePorts } from '#review-validate/application/ports/validate-ports.port.ts';

// Composition root for `validate`: it only needs to know whether RDD is on for this worktree.
export const createValidatePorts = async (requested: ReviewPortsOptions): Promise<ValidatePorts> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const modePorts = createLocalModePorts(requested);
  return {
    mode: { isEnabled: async () => (await authorizeModeOperation(modePorts, worktree, 'mutate')).allowed },
  };
};
