export interface LineRange {
  readonly start: number;
  readonly end: number;
}

export interface ChangedLineIndex {
  readonly addedLines: (path: string) => ReadonlyArray<LineRange> | undefined;
  readonly lineCount: (path: string) => number | undefined;
  readonly isDegraded: (path: string) => boolean;
}
