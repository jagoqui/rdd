import type { FileStat } from '#shared/domain/file-stat/file-stat.model.ts';

export interface AllowedRootsPorts {
  // The canonical path; rejects when the path does not exist or cannot be resolved (never falls back to the input).
  readonly realpath: (path: string) => Promise<string>;
  readonly readdir: (path: string) => Promise<Array<string>>;
  readonly lstat: (path: string) => Promise<Pick<FileStat, 'kind'> | undefined>;
}
