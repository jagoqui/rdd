import { dirname, resolve } from 'node:path';

import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type { LocatedWorktree } from '#shared/infrastructure/git-directory/find-worktree/find-worktree.model.ts';
import { resolveGitDir } from '#shared/infrastructure/git-directory/resolve-git-dir/resolve-git-dir.ts';

const climb = async (fs: RepositoryFs, directory: string): Promise<LocatedWorktree | undefined> => {
  const gitDir = await resolveGitDir(fs, directory);
  if (gitDir !== undefined) {
    return { root: directory, gitDir };
  }
  const parent = dirname(directory);
  return parent === directory ? undefined : climb(fs, parent);
};

// Like git, the nearest ancestor holding `.git` (a directory, or a `gitdir:` file) is the worktree root.
export const findWorktree = (fs: RepositoryFs, path: string): Promise<LocatedWorktree | undefined> =>
  climb(fs, resolve(path));
