import { join, resolve } from 'node:path';

import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { parseGitdirFile } from '#shared/domain/git-directory/parse-gitdir-file/parse-gitdir-file.ts';
import { RepositoryLayoutError } from '#shared/domain/git-directory/repository-layout-error/repository-layout.error.ts';
import { followSymlinks } from '#shared/infrastructure/git-directory/follow-symlinks/follow-symlinks.ts';
import { readTextFile } from '#shared/infrastructure/git-directory/read-text-file/read-text-file.ts';

// `<worktree>/.git` is a directory, or a `gitdir:` file for linked worktrees and submodules; git also follows a symbolic link there.
export const resolveGitDir = async (fs: RepositoryFs, worktree: string): Promise<string | undefined> => {
  const dotGit = join(worktree, '.git');
  const located = await followSymlinks(fs, dotGit);
  if (located?.stat.kind === 'directory') {
    return located.path;
  }
  if (located?.stat.kind !== 'file') {
    return undefined;
  }
  const target = parseGitdirFile((await readTextFile(fs, located.path)) ?? '');
  if (target === undefined) {
    throw new RepositoryLayoutError(`${dotGit} is not a valid gitdir file`);
  }
  return resolve(worktree, target);
};
