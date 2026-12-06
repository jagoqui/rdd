import { join, resolve } from 'node:path';

import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { parseGitdirFile } from '#shared/domain/git-directory/parse-gitdir-file/parse-gitdir-file.ts';
import { RepositoryLayoutError } from '#shared/domain/git-directory/repository-layout-error/repository-layout.error.ts';
import { readTextFile } from '#shared/infrastructure/git-directory/read-text-file/read-text-file.ts';

// `<worktree>/.git` is a directory, or a `gitdir:` file for linked worktrees and submodules.
export const resolveGitDir = async (fs: RepositoryFs, worktree: string): Promise<string | undefined> => {
  const dotGit = join(worktree, '.git');
  const stat = await fs.lstat(dotGit);
  if (stat?.kind === 'directory') {
    return dotGit;
  }
  if (stat?.kind !== 'file') {
    return undefined;
  }
  const target = parseGitdirFile((await readTextFile(fs, dotGit)) ?? '');
  if (target === undefined) {
    throw new RepositoryLayoutError(`${dotGit} is not a valid gitdir file`);
  }
  return resolve(worktree, target);
};
