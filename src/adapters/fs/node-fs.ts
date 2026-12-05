import { randomBytes } from 'node:crypto';
import { promises as fsp, type BigIntStats } from 'node:fs';
import { dirname, join } from 'node:path';

import type { FileStat, RepositoryFs } from '../../ports/repository-fs.ts';

const U32 = 0xffffffffn;
const NS_PER_SEC = 1_000_000_000n;

function isMissing(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  return code === 'ENOENT' || code === 'ENOTDIR';
}

function toFileStat(stat: BigIntStats): FileStat {
  const kind = stat.isSymbolicLink() ? 'symlink' : stat.isFile() ? 'file' : stat.isDirectory() ? 'directory' : 'other';
  return {
    kind,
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
  };
}

export function createNodeFs(): RepositoryFs {
  return {
    async readFile(path) {
      return fsp.readFile(path);
    },
    async readFileIfExists(path) {
      try {
        return await fsp.readFile(path);
      } catch (error) {
        if (isMissing(error)) {
          return undefined;
        }
        throw error;
      }
    },
    async lstat(path) {
      try {
        return toFileStat(await fsp.lstat(path, { bigint: true }));
      } catch (error) {
        if (isMissing(error)) {
          return undefined;
        }
        throw error;
      }
    },
    async readlink(path) {
      return fsp.readlink(path);
    },
    async readdir(path) {
      return fsp.readdir(path);
    },
    async mkdir(path) {
      await fsp.mkdir(path, { recursive: true });
    },
    async writeFileAtomic(path, data) {
      const directory = dirname(path);
      await fsp.mkdir(directory, { recursive: true });
      const temp = join(directory, `.tmp-${randomBytes(8).toString('hex')}`);
      const handle = await fsp.open(temp, 'wx', 0o444);
      try {
        await handle.writeFile(data);
        await handle.sync();
      } finally {
        await handle.close();
      }
      await fsp.rename(temp, path);
    },
  };
}
