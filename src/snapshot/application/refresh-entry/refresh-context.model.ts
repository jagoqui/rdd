import type { AttributesReader } from '#snapshot/application/ports/attributes-reader.port.ts';
import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import type { RepositoryLayoutReader } from '#snapshot/application/ports/repository-layout-reader.port.ts';
import type { PendingObject } from '#snapshot/domain/candidate-tree/candidate-tree.model.ts';
import type { FileStat } from '#snapshot/domain/file-stat/file-stat.model.ts';
import type { CheckinSettings } from '#snapshot/domain/git-config/git-config.model.ts';
import type { IndexEntry } from '#snapshot/domain/git-index/git-index.model.ts';
import type { RefusalCollector } from '#snapshot/domain/refusal/unsupported-feature.model.ts';

export interface RefreshCounters {
  rehashed: number;
}

export interface RefreshContext {
  readonly fs: RepositoryFs;
  readonly worktree: string;
  readonly objects: ObjectDatabase;
  readonly attributes: AttributesReader;
  readonly layoutReader: RepositoryLayoutReader;
  readonly settings: CheckinSettings;
  readonly indexStat: FileStat | undefined;
  readonly refusals: RefusalCollector;
  readonly pendingBlobs: Array<PendingObject>;
  readonly counters: RefreshCounters;
  readonly leadingDirectoriesAreReal: (logicalPath: string) => Promise<boolean>;
}

export interface RehashTarget {
  readonly path: string;
  readonly absolute: string;
  readonly stat: FileStat;
  readonly group: ReadonlyArray<IndexEntry>;
  readonly stage0: IndexEntry | undefined;
}
