import { join } from 'node:path';

import {
  MODE_DIRECTORY_SEGMENTS,
  OBJECT_STORE_DIRECTORY,
} from '#mode/infrastructure/locate-mode-directory/locate-mode-directory.constants.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { RepositoryLayoutError } from '#shared/domain/git-directory/repository-layout-error/repository-layout.error.ts';
import { findWorktree } from '#shared/infrastructure/git-directory/find-worktree/find-worktree.ts';
import { resolveCommonDir } from '#shared/infrastructure/git-directory/resolve-common-dir/resolve-common-dir.ts';

// RF-M2: a level that cannot be read counts as OFF. A common directory with no object store is dangling linked-worktree metadata (git itself refuses it), so it throws instead of reading as an empty clone level.
const resolveStoreRoot = async (fs: RepositoryFs, gitDir: string): Promise<string> => {
  const commonDir = await resolveCommonDir(fs, gitDir);
  if ((await fs.lstat(join(commonDir, OBJECT_STORE_DIRECTORY))) === undefined) {
    throw new RepositoryLayoutError(`${commonDir} is not a git directory: it has no ${OBJECT_STORE_DIRECTORY}`);
  }
  return commonDir;
};

export const locateModeDirectory = async (fs: RepositoryFs, path: string): Promise<string | undefined> => {
  const worktree = await findWorktree(fs, path);
  return worktree === undefined
    ? undefined
    : join(await resolveStoreRoot(fs, worktree.gitDir), ...MODE_DIRECTORY_SEGMENTS);
};
