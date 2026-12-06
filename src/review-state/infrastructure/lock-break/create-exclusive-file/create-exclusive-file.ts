import { promises as fsp } from 'node:fs';

import { hasErrorCode } from '#shared/infrastructure/has-error-code/has-error-code.ts';

export const createExclusiveFile = async (path: string, content: string): Promise<boolean> => {
  try {
    await fsp.writeFile(path, content, { flag: 'wx' });
    return true;
  } catch (error) {
    if (hasErrorCode(error, ['EEXIST'])) {
      return false;
    }
    throw error;
  }
};
