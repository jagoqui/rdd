import { addedRanges } from '#review-capture/domain/diff/added-ranges/added-ranges.ts';
import type { Hunk } from '#review-capture/domain/diff/diff.model.ts';

const hunk = (overrides: Partial<Hunk>): Hunk => ({
  oldStart: 1,
  oldCount: 0,
  newStart: 1,
  newCount: 0,
  removed: [],
  added: [],
  ...overrides,
});

describe('addedRanges', () => {
  it('lists the added lines of each hunk as an inclusive range', () => {
    expect(addedRanges([hunk({ newStart: 3, newCount: 2 }), hunk({ newStart: 10, newCount: 1 })])).toEqual([
      { start: 3, end: 4 },
      { start: 10, end: 10 },
    ]);
  });

  it('skips hunks that only remove lines', () => {
    expect(addedRanges([hunk({ oldCount: 2, newStart: 4, newCount: 0 })])).toEqual([]);
  });

  it('returns nothing without hunks', () => {
    expect(addedRanges([])).toEqual([]);
  });
});
