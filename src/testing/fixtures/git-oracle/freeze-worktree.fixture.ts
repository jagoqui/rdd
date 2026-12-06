import type { FreezeResult } from '#snapshot/application/freeze-current-changes/freeze-current-changes.model.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import { createNodeRepositoryFs } from '#snapshot/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

export const freezeWorktree = (
  worktree: string,
  fs: RepositoryFs = createNodeRepositoryFs(),
  namespace?: string,
): Promise<FreezeResult> =>
  freezeCurrentChanges(createRepositoryPorts({ fs }), namespace === undefined ? { worktree } : { worktree, namespace });
