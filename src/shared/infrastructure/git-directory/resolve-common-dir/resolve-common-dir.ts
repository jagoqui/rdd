import { join, resolve } from 'node:path';

import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { readTextFile } from '#shared/infrastructure/git-directory/read-text-file/read-text-file.ts';

export const resolveCommonDir = async (fs: RepositoryFs, gitDir: string): Promise<string> => {
  const text = await readTextFile(fs, join(gitDir, 'commondir'));
  return text === undefined ? gitDir : resolve(gitDir, text.trim());
};
