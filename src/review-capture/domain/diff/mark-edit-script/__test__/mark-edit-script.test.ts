import fc from 'fast-check';

import { MAX_EDIT_DISTANCE } from '#review-capture/domain/diff/diff.constants.ts';
import { markEditScript } from '#review-capture/domain/diff/mark-edit-script/mark-edit-script.ts';

const ids = (...values: Array<number>): Int32Array => Int32Array.from(values);

const mark = (a: Int32Array, b: Int32Array): { aChanged: Uint8Array; bChanged: Uint8Array; exact: boolean } => {
  const aChanged = new Uint8Array(a.length);
  const bChanged = new Uint8Array(b.length);
  const exact = markEditScript(a, b, aChanged, bChanged);
  return { aChanged, bChanged, exact };
};

const lcsLength = (a: ReadonlyArray<number>, b: ReadonlyArray<number>): number => {
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  const cell = (i: number, j: number): number => table[i]?.[j] ?? 0;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const row = table[i] ?? [];
      row[j] = a[i - 1] === b[j - 1] ? cell(i - 1, j - 1) + 1 : Math.max(cell(i - 1, j), cell(i, j - 1));
    }
  }
  return cell(a.length, b.length);
};

const keep = (values: Int32Array, changed: Uint8Array): Array<number> =>
  [...values].filter((_value, index) => changed[index] === 0);

describe('markEditScript', () => {
  it('marks one deleted line', () => {
    const { aChanged, bChanged, exact } = mark(ids(1, 2, 3), ids(1, 3));

    expect(exact).toBe(true);
    expect([...aChanged]).toEqual([0, 1, 0]);
    expect([...bChanged]).toEqual([0, 0]);
  });

  it('marks one inserted line', () => {
    const { aChanged, bChanged } = mark(ids(1, 3), ids(1, 2, 3));

    expect([...aChanged]).toEqual([0, 0]);
    expect([...bChanged]).toEqual([0, 1, 0]);
  });

  it('marks a replaced line on both sides', () => {
    const { aChanged, bChanged } = mark(ids(1, 2, 3), ids(1, 9, 3));

    expect([...aChanged]).toEqual([0, 1, 0]);
    expect([...bChanged]).toEqual([0, 1, 0]);
  });

  it('marks everything when nothing matches', () => {
    const { aChanged, bChanged } = mark(ids(1, 2), ids(3, 4, 5));

    expect([...aChanged]).toEqual([1, 1]);
    expect([...bChanged]).toEqual([1, 1, 1]);
  });

  it('replaces the whole range when the edit distance passes the cap, never truncating', () => {
    const size = MAX_EDIT_DISTANCE / 2 + 100;
    const a = Int32Array.from({ length: size }, (_value, index) => index);
    const b = Int32Array.from({ length: size }, (_value, index) => size + index);

    const { aChanged, bChanged, exact } = mark(a, b);

    expect(exact).toBe(false);
    expect(aChanged.every((flag) => flag === 1)).toBe(true);
    expect(bChanged.every((flag) => flag === 1)).toBe(true);
  });

  it('keeps the same unchanged lines on both sides with a minimal number of edits', () => {
    const lines = fc.array(fc.integer({ min: 0, max: 3 }), { minLength: 1, maxLength: 12 });
    fc.assert(
      fc.property(lines, lines, (left, right) => {
        const { aChanged, bChanged } = mark(Int32Array.from(left), Int32Array.from(right));
        const kept = keep(Int32Array.from(left), aChanged);
        return kept.join() === keep(Int32Array.from(right), bChanged).join() && kept.length === lcsLength(left, right);
      }),
    );
  });
});
