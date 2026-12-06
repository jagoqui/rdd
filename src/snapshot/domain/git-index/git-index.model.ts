import type { StatData } from '#snapshot/domain/file-stat/file-stat.model.ts';

export type IndexVersion = 2 | 3 | 4;

export interface IndexEntry extends StatData {
  readonly path: string;
  readonly oid: string;
  readonly mode: number;
  readonly stage: number;
  readonly assumeValid: boolean;
  readonly skipWorktree: boolean;
  readonly intentToAdd: boolean;
}

export type IndexEntryGroup = [IndexEntry, ...Array<IndexEntry>];

export interface GitIndex {
  readonly version: IndexVersion;
  readonly entries: ReadonlyArray<IndexEntry>;
  readonly ignoredExtensions: ReadonlyArray<string>;
}

export interface IndexCursor {
  readonly data: Uint8Array;
  readonly view: DataView;
  readonly version: IndexVersion;
  readonly end: number;
}

export interface EntryPath {
  readonly bytes: Uint8Array;
  readonly next: number;
}

export interface IndexEntryRead {
  readonly entry: IndexEntry;
  readonly path: EntryPath;
}
