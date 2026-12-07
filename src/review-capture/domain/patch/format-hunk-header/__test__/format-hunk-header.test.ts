import { formatHunkHeader } from '#review-capture/domain/patch/format-hunk-header/format-hunk-header.ts';

const hunk = (oldStart: number, oldCount: number, newStart: number, newCount: number) => ({
  oldStart,
  oldCount,
  newStart,
  newCount,
  removed: [],
  added: [],
});

describe('formatHunkHeader', () => {
  it('omits a count of one', () => {
    expect(formatHunkHeader(hunk(3, 1, 3, 1))).toBe('@@ -3 +3 @@');
  });

  it('keeps counts of zero and more than one', () => {
    expect(formatHunkHeader(hunk(5, 0, 6, 2))).toBe('@@ -5,0 +6,2 @@');
  });

  it('writes a deletion with the line before it', () => {
    expect(formatHunkHeader(hunk(4, 3, 3, 0))).toBe('@@ -4,3 +3,0 @@');
  });

  it('writes an added file as a range from line zero', () => {
    expect(formatHunkHeader(hunk(0, 0, 1, 12))).toBe('@@ -0,0 +1,12 @@');
  });
});
