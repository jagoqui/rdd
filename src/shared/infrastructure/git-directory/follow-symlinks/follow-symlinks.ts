import { dirname, resolve } from 'node:path';

import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { RepositoryLayoutError } from '#shared/domain/git-directory/repository-layout-error/repository-layout.error.ts';
import { MAX_SYMLINK_HOPS } from '#shared/infrastructure/git-directory/follow-symlinks/follow-symlinks.constants.ts';
import type { FollowedEntry } from '#shared/infrastructure/git-directory/follow-symlinks/follow-symlinks.model.ts';

const follow = async (fs: RepositoryFs, path: string, hops: number): Promise<FollowedEntry | undefined> => {
  const stat = await fs.lstat(path);
  if (stat?.kind !== 'symlink') {
    return stat === undefined ? undefined : { path, stat };
  }
  if (hops >= MAX_SYMLINK_HOPS) {
    throw new RepositoryLayoutError(`${path} has too many levels of symbolic links`);
  }
  const followed = await follow(fs, resolve(dirname(path), await fs.readlink(path)), hops + 1);
  if (followed === undefined) {
    throw new RepositoryLayoutError(`${path} is a dangling symbolic link`);
  }
  return followed;
};

// Resolves symbolic links the way git does for `.git`: `undefined` only when `path` itself is absent, a dangling or looping link is a broken layout.
export const followSymlinks = (fs: RepositoryFs, path: string): Promise<FollowedEntry | undefined> =>
  follow(fs, path, 0);
