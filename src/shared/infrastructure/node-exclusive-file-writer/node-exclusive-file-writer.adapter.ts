import { randomBytes } from 'node:crypto';
import { promises as fsp } from 'node:fs';
import { dirname, join } from 'node:path';

import type { ExclusiveFileWriter } from '#shared/application/ports/exclusive-file-writer.port.ts';
import { hasErrorCode } from '#shared/infrastructure/has-error-code/has-error-code.ts';

const READ_ONLY_MODE = 0o444;

const writeSynced = async (path: string, data: Uint8Array): Promise<void> => {
  const handle = await fsp.open(path, 'wx', READ_ONLY_MODE);
  try {
    await handle.writeFile(data);
    await handle.sync();
  } finally {
    await handle.close();
  }
};

const syncDirectory = async (directory: string): Promise<void> => {
  const handle = await fsp.open(directory, 'r');
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
};

const linkUnlessExists = async (temporary: string, path: string): Promise<boolean> => {
  try {
    await fsp.link(temporary, path);
    return true;
  } catch (error) {
    if (hasErrorCode(error, ['EEXIST'])) {
      return false;
    }
    throw error;
  } finally {
    await fsp.rm(temporary, { force: true });
  }
};

// link(2) publishes the fully synced temporary file under its final name and fails when that name exists,
// so a published file is never replaced: temp file, fsync, link, fsync of the directory.
export const createNodeExclusiveFileWriter = (): ExclusiveFileWriter => ({
  writeFileExclusive: async (path, data) => {
    const directory = dirname(path);
    await fsp.mkdir(directory, { recursive: true });
    const temporary = join(directory, `.tmp-${randomBytes(8).toString('hex')}`);
    await writeSynced(temporary, data);
    const published = await linkUnlessExists(temporary, path);
    await syncDirectory(directory);
    return published;
  },
});
