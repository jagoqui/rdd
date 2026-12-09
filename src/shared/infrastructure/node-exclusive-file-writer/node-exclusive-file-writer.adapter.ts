import { randomBytes } from 'node:crypto';
import { promises as fsp } from 'node:fs';
import { dirname, join } from 'node:path';

import type { ExclusiveFileWriter } from '#shared/application/ports/exclusive-file-writer.port.ts';
import { hasErrorCode } from '#shared/infrastructure/has-error-code/has-error-code.ts';
import { isDirectorySyncUnsupported, RETRYING_REMOVE } from '#shared/infrastructure/windows-fs/windows-fs.ts';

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

const syncDirectory = async (directory: string, platform: NodeJS.Platform): Promise<void> => {
  try {
    const handle = await fsp.open(directory, 'r');
    try {
      await handle.sync();
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (!isDirectorySyncUnsupported(error, platform)) {
      throw error;
    }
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
    await fsp.rm(temporary, RETRYING_REMOVE);
  }
};

// link(2) publishes the fully synced temporary file under its final name and fails when that name exists,
// so a published file is never replaced: temp file, fsync, link, fsync of the directory.
export const createNodeExclusiveFileWriter = (platform: NodeJS.Platform = process.platform): ExclusiveFileWriter => ({
  writeFileExclusive: async (path, data) => {
    const directory = dirname(path);
    await fsp.mkdir(directory, { recursive: true });
    const temporary = join(directory, `.tmp-${randomBytes(8).toString('hex')}`);
    await writeSynced(temporary, data);
    const published = await linkUnlessExists(temporary, path);
    await syncDirectory(directory, platform);
    return published;
  },
});
