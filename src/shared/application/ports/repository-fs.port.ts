import type { FileStat } from '#shared/domain/file-stat/file-stat.model.ts';

export interface RepositoryFs {
  readonly readFile: (path: string) => Promise<Uint8Array>;
  readonly readFileIfExists: (path: string) => Promise<Uint8Array | undefined>;
  readonly lstat: (path: string) => Promise<FileStat | undefined>;
  readonly readlink: (path: string) => Promise<string>;
  readonly readdir: (path: string) => Promise<Array<string>>;
  readonly mkdir: (path: string) => Promise<void>;
  readonly writeFileAtomic: (path: string, data: Uint8Array) => Promise<void>;
  readonly removeTree: (path: string) => Promise<void>;
}
