import { join } from 'node:path';

import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import { createStateStore } from '#compose-state-store.ts';
import { authorizeModeOperation } from '#mode/application/authorize-mode-operation/authorize-mode-operation.use-case.ts';
import { createLocalModePorts } from '#mode/infrastructure/local-mode-ports/create-local-mode-ports.ts';
import type { InvalidatePorts } from '#review-invalidate/application/ports/invalidate-ports.port.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

// Composition root for `invalidate`: it joins the review-state store with the mode switch (a mutating verb).
export const createInvalidatePorts = async (requested: ReviewPortsOptions): Promise<InvalidatePorts> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const layout = await createRepositoryPorts({ fs: requested.fs }).layoutReader.discover(worktree, []);
  const store = createStateStore(
    { ...requested, worktree },
    join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions'),
  );
  const modePorts = createLocalModePorts(requested);
  return {
    mode: { isEnabled: async () => (await authorizeModeOperation(modePorts, layout.worktree, 'mutate')).allowed },
    store: {
      read: (lineage) => store.read(lineage),
      markInvalidated: async (lineage, expectedRevision, reason) => {
        const current = await store.read(lineage);
        if (current === undefined) {
          return { kind: 'missing' };
        }
        const outcome = await store.replace(lineage, expectedRevision, {
          ...current.state,
          status: 'invalidated',
          invalidationReason: reason,
        });
        return outcome.kind === 'replaced' ? { kind: 'invalidated', revision: outcome.record.revision } : outcome;
      },
    },
  };
};
