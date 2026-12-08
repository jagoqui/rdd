import type { LineRange } from '#review-capture/domain/changed-line/changed-line.model.ts';

export interface Hunk {
  readonly oldStart: number;
  readonly oldCount: number;
  readonly newStart: number;
  readonly newCount: number;
  readonly removed: ReadonlyArray<string>;
  readonly added: ReadonlyArray<string>;
}

export interface FileDiff {
  readonly binary: boolean;
  readonly hunks: ReadonlyArray<Hunk>;
  readonly additions: number;
  readonly deletions: number;
  readonly newLineCount: number;
  readonly addedRanges: ReadonlyArray<LineRange>;
  readonly exact: boolean;
}

export interface LineDiff {
  readonly hunks: ReadonlyArray<Hunk>;
  readonly exact: boolean;
}

export interface ChangeSide {
  readonly ids: Int32Array;
  readonly changed: Uint8Array;
}

export interface ChangeSides {
  readonly oldSide: ChangeSide;
  readonly newSide: ChangeSide;
  readonly exact: boolean;
}

export interface ChangeGroup {
  start: number;
  end: number;
}

export interface InternedLines {
  readonly oldIds: Int32Array;
  readonly newIds: Int32Array;
}

export interface TrimmedEnds {
  readonly prefix: number;
  readonly suffix: number;
}
