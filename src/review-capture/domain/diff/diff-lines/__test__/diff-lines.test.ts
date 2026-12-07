import { buildHunks } from '#review-capture/domain/diff/build-hunks/build-hunks.ts';
import { compactChanges } from '#review-capture/domain/diff/compact-changes/compact-changes.ts';
import { diffLines } from '#review-capture/domain/diff/diff-lines/diff-lines.ts';
import { findChanges } from '#review-capture/domain/diff/find-changes/find-changes.ts';

vi.mock('#review-capture/domain/diff/find-changes/find-changes.ts');
vi.mock('#review-capture/domain/diff/compact-changes/compact-changes.ts');
vi.mock('#review-capture/domain/diff/build-hunks/build-hunks.ts');

describe('diffLines', () => {
  it('finds the changes, compacts them in place and builds the hunks from the masks', () => {
    const oldSide = { ids: Int32Array.from([1]), changed: Uint8Array.from([1]) };
    const newSide = { ids: Int32Array.from([2]), changed: Uint8Array.from([1]) };
    const hunks = [{ oldStart: 1, oldCount: 1, newStart: 1, newCount: 1, removed: ['a'], added: ['b'] }];
    vi.mocked(findChanges).mockReturnValue({ oldSide, newSide, exact: false });
    vi.mocked(buildHunks).mockReturnValue(hunks);

    expect(diffLines(['a'], ['b'])).toEqual({ hunks, exact: false });
    expect(findChanges).toHaveBeenCalledWith(['a'], ['b']);
    expect(compactChanges).toHaveBeenCalledWith(oldSide, newSide);
    expect(buildHunks).toHaveBeenCalledWith(['a'], ['b'], oldSide.changed, newSide.changed);
  });
});
