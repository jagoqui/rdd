import { findUnchangedLines } from '#assessment/domain/line-diff/find-unchanged-lines/find-unchanged-lines.ts';

const ids = (...values: Array<number>): Int32Array => Int32Array.from(values);
const flags = (kept: Uint8Array): Array<number> => [...kept];

const bruteForceLcsLength = (left: Int32Array, right: Int32Array): number => {
  const previous = new Array<number>(right.length + 1).fill(0);
  for (const leftValue of left) {
    let diagonal = 0;
    right.forEach((rightValue, index) => {
      const above = previous[index + 1] ?? 0;
      previous[index + 1] = leftValue === rightValue ? diagonal + 1 : Math.max(above, previous[index] ?? 0);
      diagonal = above;
    });
  }
  return previous[right.length] ?? 0;
};

describe('findUnchangedLines', () => {
  it('keeps everything for identical sequences', () => {
    const kept = findUnchangedLines(ids(1, 2, 3), ids(1, 2, 3));

    expect(flags(kept.old)).toEqual([1, 1, 1]);
    expect(flags(kept.new)).toEqual([1, 1, 1]);
  });

  it('keeps nothing when one side is empty', () => {
    const kept = findUnchangedLines(ids(), ids(1, 2));

    expect(flags(kept.old)).toEqual([]);
    expect(flags(kept.new)).toEqual([0, 0]);
  });

  it('marks an inserted line only on the new side', () => {
    const kept = findUnchangedLines(ids(1, 2, 3), ids(1, 9, 2, 3));

    expect(flags(kept.old)).toEqual([1, 1, 1]);
    expect(flags(kept.new)).toEqual([1, 0, 1, 1]);
  });

  it('marks a replaced line on both sides', () => {
    const kept = findUnchangedLines(ids(1, 2, 3), ids(1, 9, 3));

    expect(flags(kept.old)).toEqual([1, 0, 1]);
    expect(flags(kept.new)).toEqual([1, 0, 1]);
  });

  it('finds a longest common subsequence away from the ends', () => {
    const kept = findUnchangedLines(ids(1, 2, 3, 4, 5, 6, 7), ids(9, 2, 8, 4, 5, 9, 9, 7, 9));

    expect(kept.old.filter(Boolean)).toHaveLength(4);
    expect(kept.new.filter(Boolean)).toHaveLength(4);
  });

  it('matches a brute force LCS on pseudo random inputs', () => {
    let seed = 12345;
    const next = (bound: number): number => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % bound;
    };
    for (let round = 0; round < 200; round += 1) {
      const oldIds = Int32Array.from({ length: next(14) }, () => next(4));
      const newIds = Int32Array.from({ length: next(14) }, () => next(4));
      const expected = bruteForceLcsLength(oldIds, newIds);

      const kept = findUnchangedLines(oldIds, newIds);

      expect(kept.old.filter(Boolean)).toHaveLength(expected);
      expect(kept.new.filter(Boolean)).toHaveLength(expected);
      const keptOld = oldIds.filter((_value, index) => kept.old[index] === 1);
      const keptNew = newIds.filter((_value, index) => kept.new[index] === 1);
      expect([...keptOld]).toEqual([...keptNew]);
    }
  });

  it('treats the undiffed remainder as changed once the step budget is spent', () => {
    const kept = findUnchangedLines(ids(1, 2, 3, 4, 5), ids(1, 6, 7, 8, 5), 1);

    expect(flags(kept.old)).toEqual([1, 0, 0, 0, 1]);
    expect(flags(kept.new)).toEqual([1, 0, 0, 0, 1]);
  });
});
