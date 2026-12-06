import { join } from 'node:path';

import { MODE_DIRECTORY_SEGMENTS } from '#mode/infrastructure/locate-mode-directory/locate-mode-directory.constants.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { findWorktree } from '#shared/infrastructure/git-directory/find-worktree/find-worktree.ts';
import { resolveCommonDir } from '#shared/infrastructure/git-directory/resolve-common-dir/resolve-common-dir.ts';

export const locateModeDirectory = async (fs: RepositoryFs, path: string): Promise<string | undefined> => {
  const worktree = await findWorktree(fs, path);
  return worktree === undefined
    ? undefined
    : join(await resolveCommonDir(fs, worktree.gitDir), ...MODE_DIRECTORY_SEGMENTS);
};
