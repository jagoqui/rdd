import { findChanges } from '#review-capture/domain/diff/find-changes/find-changes.ts';
import { internLines } from '#review-capture/domain/diff/intern-lines/intern-lines.ts';
import { markEditScript } from '#review-capture/domain/diff/mark-edit-script/mark-edit-script.ts';
import { trimCommonEnds } from '#review-capture/domain/diff/trim-common-ends/trim-common-ends.ts';

vi.mock('#review-capture/domain/diff/intern-lines/intern-lines.ts');
vi.mock('#review-capture/domain/diff/trim-common-ends/trim-common-ends.ts');
vi.mock('#review-capture/domain/diff/mark-edit-script/mark-edit-script.ts');

const ids = (...values: Array<number>): Int32Array => Int32Array.from(values);

describe('findChanges', () => {
  it('runs the edit script only on the middle that the shared ends leave', () => {
    vi.mocked(internLines).mockReturnValue({ oldIds: ids(1, 2, 3, 4), newIds: ids(1, 9, 8, 4) });
    vi.mocked(trimCommonEnds).mockReturnValue({ prefix: 1, suffix: 1 });
    vi.mocked(markEditScript).mockImplementation((_a, _b, aChanged, bChanged) => {
      aChanged.fill(1);
      bChanged[0] = 1;
      return false;
    });

    const { oldSide, newSide, exact } = findChanges(['a', 'b', 'c', 'd'], ['a', 'x', 'y', 'd']);

    expect(exact).toBe(false);
    expect(internLines).toHaveBeenCalledWith(['a', 'b', 'c', 'd'], ['a', 'x', 'y', 'd']);
    expect(vi.mocked(markEditScript).mock.calls[0]?.[0]).toEqual(ids(2, 3));
    expect(vi.mocked(markEditScript).mock.calls[0]?.[1]).toEqual(ids(9, 8));
    expect([...oldSide.changed]).toEqual([0, 1, 1, 0]);
    expect([...newSide.changed]).toEqual([0, 1, 0, 0]);
    expect(oldSide.ids).toEqual(ids(1, 2, 3, 4));
  });

  it('marks every new line without an edit script when the old middle is empty', () => {
    vi.mocked(internLines).mockReturnValue({ oldIds: ids(1), newIds: ids(1, 2, 3) });
    vi.mocked(trimCommonEnds).mockReturnValue({ prefix: 1, suffix: 0 });

    const { oldSide, newSide, exact } = findChanges(['a'], ['a', 'b', 'c']);

    expect(exact).toBe(true);
    expect(markEditScript).not.toHaveBeenCalled();
    expect([...oldSide.changed]).toEqual([0]);
    expect([...newSide.changed]).toEqual([0, 1, 1]);
  });

  it('marks every old line without an edit script when the new middle is empty', () => {
    vi.mocked(internLines).mockReturnValue({ oldIds: ids(1, 2), newIds: ids(2) });
    vi.mocked(trimCommonEnds).mockReturnValue({ prefix: 0, suffix: 1 });

    const { oldSide, newSide } = findChanges(['a', 'b'], ['b']);

    expect(markEditScript).not.toHaveBeenCalled();
    expect([...oldSide.changed]).toEqual([1, 0]);
    expect([...newSide.changed]).toEqual([0]);
  });
});
