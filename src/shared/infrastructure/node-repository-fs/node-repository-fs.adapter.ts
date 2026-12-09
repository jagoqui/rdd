import { randomBytes } from 'node:crypto';
import { type BigIntStats, promises as fsp } from 'node:fs';
import { dirname, join } from 'node:path';

import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type { FileKind, FileStat } from '#shared/domain/file-stat/file-stat.model.ts';
import { hasErrorCode } from '#shared/infrastructure/has-error-code/has-error-code.ts';
import { renameReplacing } from '#shared/infrastructure/windows-fs/windows-fs.ts';

const U32 = 0xffffffffn;
const NS_PER_SEC = 1_000_000_000n;
const MISSING_CODES = ['ENOENT', 'ENOTDIR'];
const READ_ONLY_MODE = 0o444;

const fileKind = (stat: BigIntStats): FileKind => {
  if (stat.isSymbolicLink()) {
    return 'symlink';
  }
  if (stat.isFile()) {
    return 'file';
  }
  return stat.isDirectory() ? 'directory' : 'other';
};

// git stores stat fields truncated to 32 bits in the index; the same truncation keeps them comparable.
const toFileStat = (stat: BigIntStats): FileStat => ({
  kind: fileKind(stat),
  mode: Number(stat.mode),
  size: Number(stat.size & U32),
  ino: Number(stat.ino & U32),
  uid: Number(stat.uid & U32),
  gid: Number(stat.gid & U32),
  dev: Number(stat.dev & U32),
  mtimeSec: Number((stat.mtimeNs / NS_PER_SEC) & U32),
  mtimeNsec: Number(stat.mtimeNs % NS_PER_SEC),
  ctimeSec: Number((stat.ctimeNs / NS_PER_SEC) & U32),
  ctimeNsec: Number(stat.ctimeNs % NS_PER_SEC),
});

const undefinedWhenMissing = async <T>(run: () => Promise<T>): Promise<T | undefined> => {
  try {
    return await run();
  } catch (error) {
    if (hasErrorCode(error, MISSING_CODES)) {
      return undefined;
    }
    throw error;
  }
};

const writeFileAtomic = async (path: string, data: Uint8Array): Promise<void> => {
  const directory = dirname(path);
  await fsp.mkdir(directory, { recursive: true });
  const temporary = join(directory, `.tmp-${randomBytes(8).toString('hex')}`);
  const handle = await fsp.open(temporary, 'wx', READ_ONLY_MODE);
  try {
    await handle.writeFile(data);
    await handle.sync();
  } finally {
    await handle.close();
  }
  try {
    await renameReplacing(fsp.rename, temporary, path);
  } catch (error) {
    await fsp.rm(temporary, { force: true });
    throw error;
  }
};

export const createNodeRepositoryFs = (): RepositoryFs => ({
  readFile: (path) => fsp.readFile(path),
  readFileIfExists: (path) => undefinedWhenMissing(() => fsp.readFile(path)),
  lstat: (path) => undefinedWhenMissing(async () => toFileStat(await fsp.lstat(path, { bigint: true }))),
  readlink: (path) => fsp.readlink(path),
  readdir: (path) => fsp.readdir(path),
  mkdir: async (path) => {
    await fsp.mkdir(path, { recursive: true });
  },
  writeFileAtomic,
  removeTree: (path) => fsp.rm(path, { recursive: true, force: true }),
});
