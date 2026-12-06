import { join } from 'node:path';

import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';

// git symlinks.c has_symlink_leading_path: a path under a symlinked or missing directory counts as
// deleted and is never read through the link.
export const createLeadingDirectoryCheck = (
  fs: RepositoryFs,
  worktree: string,
): ((logicalPath: string) => Promise<boolean>) => {
  const checks = new Map<string, Promise<boolean>>();
  const isRealDirectory = (logicalDirectory: string): Promise<boolean> => {
    const cached = checks.get(logicalDirectory);
    if (cached !== undefined) {
      return cached;
    }
    const pending = fs.lstat(join(worktree, ...logicalDirectory.split('/'))).then((stat) => stat?.kind === 'directory');
    checks.set(logicalDirectory, pending);
    return pending;
  };
  return async (logicalPath) => {
    const segments = logicalPath.split('/');
    for (let depth = 1; depth < segments.length; depth += 1) {
      if (!(await isRealDirectory(segments.slice(0, depth).join('/')))) {
        return false;
      }
    }
    return true;
  };
};
