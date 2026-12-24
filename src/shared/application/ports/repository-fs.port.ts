import type { FileStat } from '#shared/domain/file-stat/file-stat.model.ts';

export interface RepositoryFs {
  readonly readFile: (path: string) => Promise<Uint8Array>;
  readonly readFileIfExists: (path: string) => Promise<Uint8Array | undefined>;
  readonly lstat: (path: string) => Promise<FileStat | undefined>;
  readonly readlink: (path: string) => Promise<string>;
  readonly readdir: (path: string) => Promise<Array<string>>;
  // The canonical spelling of an existing path (symlinks and Windows short names resolved), or undefined when it does
  // not exist. Optional: a file system that cannot canonicalize (a mirror, a tunnel) leaves it out and callers compare
  // paths as given.
  readonly realpath?: (path: string) => Promise<string | undefined>;
  readonly mkdir: (path: string) => Promise<void>;
  readonly writeFileAtomic: (path: string, data: Uint8Array) => Promise<void>;
  readonly removeTree: (path: string) => Promise<void>;
}
