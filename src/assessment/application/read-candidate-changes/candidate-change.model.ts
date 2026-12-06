import type { TreeObjectEntry } from '#assessment/application/ports/tree-object-reader.port.ts';
import type { DiffStat } from '#assessment/domain/diff-stat/diff-stat.model.ts';

export interface CandidateChange {
  readonly stat: DiffStat;
  readonly oldSize: number;
  readonly newSize: number;
  readonly readOld: () => Promise<Uint8Array | undefined>;
  readonly readNew: () => Promise<Uint8Array | undefined>;
}

export interface ChangedEntryPair {
  readonly path: string;
  readonly oldEntry: TreeObjectEntry | undefined;
  readonly newEntry: TreeObjectEntry | undefined;
}
