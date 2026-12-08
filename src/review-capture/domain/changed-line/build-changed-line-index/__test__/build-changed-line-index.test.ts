import { buildChangedLineIndex } from '#review-capture/domain/changed-line/build-changed-line-index/build-changed-line-index.ts';
import { createAdded, createDeleted, createFileDiff, createModified } from '#review-capture/domain/patch/patch.mock.ts';

describe('buildChangedLineIndex', () => {
  const index = buildChangedLineIndex([
    createModified({
      path: 'a.ts',
      diff: createFileDiff({ addedRanges: [{ start: 2, end: 3 }], newLineCount: 10 }),
    }),
    createAdded({ path: 'bin.png', diff: createFileDiff({ binary: true }) }),
    createAdded({ path: 'big.ts', diff: createFileDiff({ exact: false }) }),
    createDeleted({ path: 'gone.ts' }),
  ]);

  it('lists the added ranges and the line count of a changed path', () => {
    expect(index.addedLines('a.ts')).toEqual([{ start: 2, end: 3 }]);
    expect(index.lineCount('a.ts')).toBe(10);
    expect(index.isDegraded('a.ts')).toBe(false);
  });

  it('degrades a binary file and an inexact diff', () => {
    expect(index.isDegraded('bin.png')).toBe(true);
    expect(index.isDegraded('big.ts')).toBe(true);
  });

  it('knows nothing about a deleted or an unchanged path', () => {
    for (const path of ['gone.ts', 'other.ts']) {
      expect(index.addedLines(path)).toBeUndefined();
      expect(index.lineCount(path)).toBeUndefined();
      expect(index.isDegraded(path)).toBe(false);
    }
  });
});
