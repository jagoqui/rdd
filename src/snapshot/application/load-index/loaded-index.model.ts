import type { FileStat } from '#snapshot/domain/file-stat/file-stat.model.ts';
import type { IndexEntry } from '#snapshot/domain/git-index/git-index.model.ts';

export interface LoadedIndex {
  readonly entries: ReadonlyArray<IndexEntry>;
  readonly stat: FileStat | undefined;
}
