import { nextGroup } from '#review-capture/domain/diff/next-group/next-group.ts';

const side = (...changed: Array<number>): { ids: Int32Array; changed: Uint8Array } => ({
  ids: new Int32Array(changed.length),
  changed: Uint8Array.from(changed),
});

describe('nextGroup', () => {
  it('moves past the unchanged line to the next run of changes', () => {
    const group = { start: 0, end: 1 };

    expect(nextGroup(side(1, 0, 1, 1, 0), group)).toBe(true);
    expect(group).toEqual({ start: 2, end: 4 });
  });

  it('lands on an empty group between two unchanged lines', () => {
    const group = { start: 0, end: 0 };

    expect(nextGroup(side(0, 0, 1), group)).toBe(true);
    expect(group).toEqual({ start: 1, end: 1 });
  });

  it('reports the end of the side', () => {
    const group = { start: 1, end: 2 };

    expect(nextGroup(side(0, 1), group)).toBe(false);
    expect(group).toEqual({ start: 1, end: 2 });
  });
});
