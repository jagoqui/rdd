import fc from 'fast-check';

import type { LineCount } from '#review-capture/domain/correction/correction.model.ts';
import { countChangedLines } from '#review-capture/domain/correction/count-changed-lines/count-changed-lines.ts';

const sumOf = (entries: ReadonlyArray<LineCount>): number =>
  entries.reduce((sum, entry) => sum + entry.additions + entry.deletions, 0);

describe('countChangedLines', () => {
  it('adds the additions and the deletions of every entry', () => {
    expect(
      countChangedLines([
        { additions: 100, deletions: 1 },
        { additions: 0, deletions: 5 },
        { additions: 3, deletions: 0 },
      ]),
    ).toBe(109);
  });

  it('counts an atomic line replacement as two changed lines', () => {
    expect(countChangedLines([{ additions: 1, deletions: 1 }])).toBe(2);
  });

  it('counts no lines for no entries', () => {
    expect(countChangedLines([])).toBe(0);
  });

  it.each([
    ['a negative addition', { additions: -1, deletions: 0 }],
    ['a negative deletion', { additions: 0, deletions: -1 }],
    ['a fractional addition', { additions: 1.5, deletions: 0 }],
    ['a not-a-number deletion', { additions: 0, deletions: Number.NaN }],
    ['an infinite addition', { additions: Number.POSITIVE_INFINITY, deletions: 0 }],
  ])('refuses %s with no count', (_name, entry) => {
    expect(countChangedLines([{ additions: 1, deletions: 1 }, entry])).toBeUndefined();
  });

  it('equals the sum of all counts for any non-negative integer entries', () => {
    const entries = fc.array(fc.record({ additions: fc.nat(1000), deletions: fc.nat(1000) }));

    fc.assert(fc.property(entries, (stats) => countChangedLines(stats) === sumOf(stats)));
  });
});
