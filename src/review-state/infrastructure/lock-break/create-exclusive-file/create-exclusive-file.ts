import { promises as fsp } from 'node:fs';

import { isAccessDenied, isNameTaken } from '#shared/infrastructure/windows-fs/windows-fs.ts';

const write = (path: string, content: string): Promise<void> => fsp.writeFile(path, content, { flag: 'wx' });

// Access denied on Windows means a holder when something is at the name (open elsewhere or pending deletion, where
// even looking at it can be denied) and a real permission failure when nothing is. When the holder vanished between
// the denied create and the look, the create is tried once more.
const heldOrRetry = async (path: string, content: string, denied: unknown, platform: NodeJS.Platform) => {
  const looked = await fsp.lstat(path).then(
    () => 'present' as const,
    (error: unknown) => (isAccessDenied(error, platform) ? ('present' as const) : ('absent' as const)),
  );
  if (looked === 'present') {
    return false;
  }
  try {
    await write(path, content);
    return true;
  } catch (retry) {
    if (isNameTaken(retry, platform)) {
      return false;
    }
    throw isAccessDenied(retry, platform) ? denied : retry;
  }
};

// False means the name is taken or held right now (EEXIST everywhere; on Windows also a file open elsewhere or pending
// deletion). The lock polls on false, so contention never becomes a crash; a real permission failure still throws.
export const createExclusiveFile = async (
  path: string,
  content: string,
  platform: NodeJS.Platform = process.platform,
): Promise<boolean> => {
  try {
    await write(path, content);
    return true;
  } catch (error) {
    if (isNameTaken(error, platform)) {
      return false;
    }
    if (isAccessDenied(error, platform)) {
      return heldOrRetry(path, content, error, platform);
    }
    throw error;
  }
};
