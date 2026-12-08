import { previousGroup } from '#review-capture/domain/diff/previous-group/previous-group.ts';

const side = (...changed: Array<number>): { ids: Int32Array; changed: Uint8Array } => ({
  ids: new Int32Array(changed.length),
  changed: Uint8Array.from(changed),
});

describe('previousGroup', () => {
  it('moves back over the unchanged line to the previous run of changes', () => {
    const group = { start: 4, end: 5 };

    expect(previousGroup(side(0, 1, 1, 0, 1), group)).toBe(true);
    expect(group).toEqual({ start: 1, end: 3 });
  });

  it('lands on an empty group before the first unchanged line', () => {
    const group = { start: 1, end: 1 };

    expect(previousGroup(side(0, 0), group)).toBe(true);
    expect(group).toEqual({ start: 0, end: 0 });
  });

  it('reports the start of the side', () => {
    const group = { start: 0, end: 1 };

    expect(previousGroup(side(1, 0), group)).toBe(false);
    expect(group).toEqual({ start: 0, end: 1 });
  });
});
