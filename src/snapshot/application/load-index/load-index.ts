import { join } from 'node:path';

import type { LoadedIndex } from '#snapshot/application/load-index/loaded-index.model.ts';
import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import { readIndex } from '#snapshot/domain/git-index/read-index/read-index.ts';

export const loadIndex = async (fs: RepositoryFs, gitDir: string): Promise<LoadedIndex> => {
  const indexPath = join(gitDir, 'index');
  const bytes = await fs.readFileIfExists(indexPath);
  if (bytes === undefined) {
    return { entries: [], stat: undefined };
  }
  const stat = await fs.lstat(indexPath);
  return { entries: readIndex(bytes).entries, stat };
};
