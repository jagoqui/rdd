import { compactChanges } from '#review-capture/domain/diff/compact-changes/compact-changes.ts';
import type { ChangeSide } from '#review-capture/domain/diff/diff.model.ts';

const side = (ids: Array<number>, changed: Array<number>): ChangeSide => ({
  ids: Int32Array.from(ids),
  changed: Uint8Array.from(changed),
});

describe('compactChanges', () => {
  it('slides a change group down to the last equivalent position', () => {
    const oldSide = side([1, 2, 2, 3], [0, 1, 0, 0]);
    const newSide = side([1, 2, 3], [0, 0, 0]);

    compactChanges(oldSide, newSide);

    expect([...oldSide.changed]).toEqual([0, 0, 1, 0]);
    expect([...newSide.changed]).toEqual([0, 0, 0]);
  });

  it('keeps a group where it already lines up with a change of the other side', () => {
    const oldSide = side([5, 1, 1, 6], [0, 0, 1, 0]);
    const newSide = side([5, 1, 7, 6], [0, 0, 1, 0]);

    compactChanges(oldSide, newSide);

    expect([...oldSide.changed]).toEqual([0, 0, 1, 0]);
  });

  it('slides back up to the position that lines up with a change of the other side', () => {
    const oldSide = side([5, 1, 1, 6], [0, 0, 1, 0]);
    const newSide = side([5, 7, 1, 6], [0, 1, 0, 0]);

    compactChanges(oldSide, newSide);

    expect([...oldSide.changed]).toEqual([0, 1, 0, 0]);
    expect([...newSide.changed]).toEqual([0, 1, 0, 0]);
  });

  it('merges two groups that touch once one slides over the line between them', () => {
    const oldSide = side([7, 2, 2, 2, 8], [0, 1, 0, 1, 0]);
    const newSide = side([7, 2, 8], [0, 0, 0]);

    compactChanges(oldSide, newSide);

    expect([...oldSide.changed]).toEqual([0, 0, 1, 1, 0]);
  });

  it('compacts both sides', () => {
    const oldSide = side([1, 2, 3], [0, 0, 0]);
    const newSide = side([1, 2, 2, 3], [0, 1, 0, 0]);

    compactChanges(oldSide, newSide);

    expect([...newSide.changed]).toEqual([0, 0, 1, 0]);
  });

  it('leaves identical content alone', () => {
    const oldSide = side([1, 2], [0, 0]);
    const newSide = side([1, 2], [0, 0]);

    compactChanges(oldSide, newSide);

    expect([...oldSide.changed]).toEqual([0, 0]);
    expect([...newSide.changed]).toEqual([0, 0]);
  });
});
