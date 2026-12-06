import type { PromiseFsClient } from 'isomorphic-git';

import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import type { FileStat } from '#snapshot/domain/file-stat/file-stat.model.ts';
import { hasErrorCode } from '#snapshot/infrastructure/has-error-code/has-error-code.ts';

type ReadFileOptions = string | { readonly encoding?: string } | undefined;

const MS_PER_SEC = 1000;
const NS_PER_MS = 1e6;

const fsError = (code: string, message: string, path: string): Error =>
  Object.assign(new Error(`${code}: ${message}, '${path}'`), { code });

const enoent = (path: string): Error => fsError('ENOENT', 'no such file or directory', path);

const toIsomorphicStat = (stat: FileStat) => ({
  isFile: () => stat.kind === 'file',
  isDirectory: () => stat.kind === 'directory',
  isSymbolicLink: () => stat.kind === 'symlink',
  mode: stat.mode,
  size: stat.size,
  ino: stat.ino,
  uid: stat.uid,
  gid: stat.gid,
  dev: stat.dev,
  mtimeMs: stat.mtimeSec * MS_PER_SEC + stat.mtimeNsec / NS_PER_MS,
  ctimeMs: stat.ctimeSec * MS_PER_SEC + stat.ctimeNsec / NS_PER_MS,
  mtimeSeconds: stat.mtimeSec,
  mtimeNanoseconds: stat.mtimeNsec,
  ctimeSeconds: stat.ctimeSec,
  ctimeNanoseconds: stat.ctimeNsec,
});

const encodingOf = (options: ReadFileOptions): string | undefined =>
  typeof options === 'string' ? options : options?.encoding;

export const toIsomorphicGitFs = (fs: RepositoryFs): PromiseFsClient => {
  const stat = async (path: string) => {
    const result = await fs.lstat(path);
    if (result === undefined) {
      throw enoent(path);
    }
    return toIsomorphicStat(result);
  };
  const refuse = async (path: string): Promise<never> => {
    throw fsError('EROFS', 'repository objects are read-only', path);
  };
  const readFile = async (path: string, options?: ReadFileOptions) => {
    const data = await fs.readFileIfExists(path);
    if (data === undefined) {
      throw enoent(path);
    }
    const buffer = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    const encoding = encodingOf(options);
    return encoding !== undefined && Buffer.isEncoding(encoding) ? buffer.toString(encoding) : buffer;
  };
  const readdir = async (path: string) => {
    try {
      return await fs.readdir(path);
    } catch (error) {
      throw hasErrorCode(error, ['ENOENT', 'ENOTDIR']) ? enoent(path) : error;
    }
  };
  return {
    promises: {
      readFile,
      readdir,
      stat,
      lstat: stat,
      readlink: (path: string) => fs.readlink(path),
      writeFile: refuse,
      mkdir: refuse,
      rmdir: refuse,
      unlink: refuse,
      symlink: refuse,
      chmod: refuse,
    },
  };
};
