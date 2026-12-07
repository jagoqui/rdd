import type { LineRange } from '#review-capture/domain/changed-line/changed-line.model.ts';
import type { Hunk } from '#review-capture/domain/diff/diff.model.ts';

export const addedRanges = (hunks: ReadonlyArray<Hunk>): ReadonlyArray<LineRange> =>
  hunks
    .filter(({ newCount }) => newCount > 0)
    .map(({ newStart, newCount }) => ({ start: newStart, end: newStart + newCount - 1 }));
