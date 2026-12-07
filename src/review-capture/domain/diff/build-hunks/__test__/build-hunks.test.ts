import { buildHunks } from '#review-capture/domain/diff/build-hunks/build-hunks.ts';

const flags = (...values: Array<number>): Uint8Array => Uint8Array.from(values);

describe('buildHunks', () => {
  it('builds one hunk for a replaced line, numbered like git', () => {
    expect(buildHunks(['a\n', 'b\n', 'c\n'], ['a\n', 'B\n', 'c\n'], flags(0, 1, 0), flags(0, 1, 0))).toEqual([
      { oldStart: 2, oldCount: 1, newStart: 2, newCount: 1, removed: ['b\n'], added: ['B\n'] },
    ]);
  });

  it('numbers a pure insertion after the line that precedes it', () => {
    expect(buildHunks(['a\n', 'c\n'], ['a\n', 'b\n', 'c\n'], flags(0, 0), flags(0, 1, 0))).toEqual([
      { oldStart: 1, oldCount: 0, newStart: 2, newCount: 1, removed: [], added: ['b\n'] },
    ]);
  });

  it('numbers a pure deletion after the line that precedes it', () => {
    expect(buildHunks(['a\n', 'b\n', 'c\n'], ['a\n', 'c\n'], flags(0, 1, 0), flags(0, 0))).toEqual([
      { oldStart: 2, oldCount: 1, newStart: 1, newCount: 0, removed: ['b\n'], added: [] },
    ]);
  });

  it('numbers an insertion at the top as line zero', () => {
    expect(buildHunks([], ['a\n', 'b\n'], flags(), flags(1, 1))).toEqual([
      { oldStart: 0, oldCount: 0, newStart: 1, newCount: 2, removed: [], added: ['a\n', 'b\n'] },
    ]);
  });

  it('splits changes that unchanged lines separate', () => {
    const hunks = buildHunks(
      ['a\n', 'b\n', 'c\n', 'd\n'],
      ['A\n', 'b\n', 'c\n', 'D\n'],
      flags(1, 0, 0, 1),
      flags(1, 0, 0, 1),
    );

    expect(hunks.map(({ oldStart, newStart }) => [oldStart, newStart])).toEqual([
      [1, 1],
      [4, 4],
    ]);
  });

  it('returns no hunks for identical content', () => {
    expect(buildHunks(['a\n'], ['a\n'], flags(0), flags(0))).toEqual([]);
  });
});
