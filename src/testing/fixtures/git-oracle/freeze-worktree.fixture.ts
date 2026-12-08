import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import type { FreezeResult } from '#snapshot/application/freeze-current-changes/freeze-current-changes.model.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

export const freezeWorktree = (
  worktree: string,
  fs: RepositoryFs = createNodeRepositoryFs(),
  namespace?: string,
): Promise<FreezeResult> =>
  freezeCurrentChanges(createRepositoryPorts({ fs }), namespace === undefined ? { worktree } : { worktree, namespace });
