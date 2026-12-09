import { promises as fsp } from 'node:fs';

import { isCreateContention } from '#shared/infrastructure/windows-fs/windows-fs.ts';

// False means the name is taken or held right now (EEXIST everywhere; on Windows also a file open elsewhere or pending
// deletion). The lock polls on false, so contention never becomes a crash.
export const createExclusiveFile = async (
  path: string,
  content: string,
  platform: NodeJS.Platform = process.platform,
): Promise<boolean> => {
  try {
    await fsp.writeFile(path, content, { flag: 'wx' });
    return true;
  } catch (error) {
    if (isCreateContention(error, platform)) {
      return false;
    }
    throw error;
  }
};
