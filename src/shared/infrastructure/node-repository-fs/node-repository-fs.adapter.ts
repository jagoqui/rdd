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
// Windows has no permission bits: 0o444 only sets the read-only attribute, and a read-only file cannot be replaced by
// a rename (EPERM). The records are never edited in place, so there the attribute buys nothing and breaks rewrites.
const WRITABLE_MODE = 0o666;

const fileKind = (stat: BigIntStats): FileKind => {
  if (stat.isSymbolicLink()) {
    return 'symlink';
  }
  if (stat.isFile()) {
    return 'file';
  }
  return stat.isDirectory() ? 'directory' : 'other';
};

// Git for Windows fills its stat from the Win32 file attributes: inode, owner and group are always 0 and the "ctime"
// is the creation time. Node reports a file index and the change time there, which would never match the index.
const toFileStat = (stat: BigIntStats, platform: NodeJS.Platform): FileStat => {
  const isWindows = platform === 'win32';
  const changedNs = isWindows ? stat.birthtimeNs : stat.ctimeNs;
  return {
    kind: fileKind(stat),
    mode: Number(stat.mode),
    // git stores stat fields truncated to 32 bits in the index; the same truncation keeps them comparable.
    size: Number(stat.size & U32),
    ino: isWindows ? 0 : Number(stat.ino & U32),
    uid: isWindows ? 0 : Number(stat.uid & U32),
    gid: isWindows ? 0 : Number(stat.gid & U32),
    dev: isWindows ? 0 : Number(stat.dev & U32),
    mtimeSec: Number((stat.mtimeNs / NS_PER_SEC) & U32),
    mtimeNsec: Number(stat.mtimeNs % NS_PER_SEC),
    ctimeSec: Number((changedNs / NS_PER_SEC) & U32),
    ctimeNsec: Number(changedNs % NS_PER_SEC),
  };
};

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

const writeFileAtomic = async (
  path: string,
  data: Uint8Array,
  mode: number,
  platform: NodeJS.Platform,
): Promise<void> => {
  const directory = dirname(path);
  await fsp.mkdir(directory, { recursive: true });
  const temporary = join(directory, `.tmp-${randomBytes(8).toString('hex')}`);
  const handle = await fsp.open(temporary, 'wx', mode);
  try {
    await handle.writeFile(data);
    await handle.sync();
  } finally {
    await handle.close();
  }
  try {
    await renameReplacing(fsp.rename, temporary, path, platform);
  } catch (error) {
    await fsp.rm(temporary, { force: true });
    throw error;
  }
};

export const createNodeRepositoryFs = (platform: NodeJS.Platform = process.platform): RepositoryFs => ({
  readFile: (path) => fsp.readFile(path),
  readFileIfExists: (path) => undefinedWhenMissing(() => fsp.readFile(path)),
  lstat: (path) => undefinedWhenMissing(async () => toFileStat(await fsp.lstat(path, { bigint: true }), platform)),
  readlink: async (path) => {
    const target = await fsp.readlink(path);
    // libuv writes link targets with backslashes on Windows; git stores and compares them with slashes.
    return platform === 'win32' ? target.replaceAll('\\', '/') : target;
  },
  readdir: (path) => fsp.readdir(path),
  realpath: (path) => undefinedWhenMissing(() => fsp.realpath(path)),
  mkdir: async (path) => {
    await fsp.mkdir(path, { recursive: true });
  },
  writeFileAtomic: (path, data) =>
    writeFileAtomic(path, data, platform === 'win32' ? WRITABLE_MODE : READ_ONLY_MODE, platform),
  removeTree: (path) => fsp.rm(path, { recursive: true, force: true }),
});
