export interface LineDiff {
  readonly added: ReadonlyArray<string>;
  readonly deleted: number;
  readonly binary: boolean;
}

export interface InternedLines {
  readonly old: Int32Array;
  readonly new: Int32Array;
}

export interface KeptLines {
  readonly old: Uint8Array;
  readonly new: Uint8Array;
}

export interface LineRange {
  readonly oldStart: number;
  readonly oldEnd: number;
  readonly newStart: number;
  readonly newEnd: number;
}

export interface MiddleSnake {
  readonly startOld: number;
  readonly startNew: number;
  readonly endOld: number;
  readonly endNew: number;
}

export interface DiffBudget {
  remaining: number;
}

export interface Frontier {
  readonly get: (diagonal: number) => number;
  readonly set: (diagonal: number, reach: number) => void;
}
