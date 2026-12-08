import type { LineCount } from '#review-capture/domain/correction/correction.model.ts';

const isCount = (value: number): boolean => Number.isInteger(value) && value >= 0;

export const countChangedLines = (stats: ReadonlyArray<LineCount>): number | undefined => {
  let total = 0;
  for (const { additions, deletions } of stats) {
    if (!isCount(additions) || !isCount(deletions)) {
      return undefined;
    }
    total += additions + deletions;
  }
  return total;
};
