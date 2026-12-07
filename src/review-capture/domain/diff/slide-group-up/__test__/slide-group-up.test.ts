import { slideGroupUp } from '#review-capture/domain/diff/slide-group-up/slide-group-up.ts';

const side = (ids: Array<number>, changed: Array<number>): { ids: Int32Array; changed: Uint8Array } => ({
  ids: Int32Array.from(ids),
  changed: Uint8Array.from(changed),
});

describe('slideGroupUp', () => {
  it('rotates the group one line up when the previous line equals its last line', () => {
    const target = side([7, 7, 5], [0, 1, 0]);
    const group = { start: 1, end: 2 };

    expect(slideGroupUp(target, group)).toBe(true);
    expect([...target.changed]).toEqual([1, 0, 0]);
    expect(group).toEqual({ start: 0, end: 1 });
  });

  it('merges with the group that precedes when they touch', () => {
    const target = side([8, 7, 7, 5], [1, 0, 1, 0]);
    const group = { start: 2, end: 3 };

    expect(slideGroupUp(target, group)).toBe(true);
    expect(group).toEqual({ start: 0, end: 2 });
  });

  it('refuses when the lines differ', () => {
    const target = side([8, 7, 5], [0, 1, 0]);
    const group = { start: 1, end: 2 };

    expect(slideGroupUp(target, group)).toBe(false);
    expect(group).toEqual({ start: 1, end: 2 });
  });

  it('refuses at the start of the side', () => {
    const target = side([7, 7], [1, 0]);
    const group = { start: 0, end: 1 };

    expect(slideGroupUp(target, group)).toBe(false);
  });
});
