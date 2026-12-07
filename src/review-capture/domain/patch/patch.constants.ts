export const DEV_NULL = '/dev/null';

export const NO_NEWLINE_MARKER = '\\ No newline at end of file';

export const NAME_STATUS_LETTERS = { added: 'A', modified: 'M', deleted: 'D' } as const;

export const RENAME_LETTER = 'R';

export const RENAME_SCORE_WIDTH = 3;

export const BINARY_NUMSTAT_COUNT = '-';

export const FULL_SIMILARITY_PERCENT = 100;

export const QUOTE_ESCAPES: ReadonlyArray<readonly [number, string]> = [
  [7, '\\a'],
  [8, '\\b'],
  [9, '\\t'],
  [10, '\\n'],
  [11, '\\v'],
  [12, '\\f'],
  [13, '\\r'],
  [34, '\\"'],
  [92, '\\\\'],
];

export const FIRST_QUOTED_CONTROL_BYTE = 0x20;

export const DELETE_BYTE = 0x7f;
