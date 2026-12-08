import { slideGroupDown } from '#review-capture/domain/diff/slide-group-down/slide-group-down.ts';

const side = (ids: Array<number>, changed: Array<number>): { ids: Int32Array; changed: Uint8Array } => ({
  ids: Int32Array.from(ids),
  changed: Uint8Array.from(changed),
});

describe('slideGroupDown', () => {
  it('rotates the group one line down when the next line equals its first line', () => {
    const target = side([5, 7, 7], [0, 1, 0]);
    const group = { start: 1, end: 2 };

    expect(slideGroupDown(target, group)).toBe(true);
    expect([...target.changed]).toEqual([0, 0, 1]);
    expect(group).toEqual({ start: 2, end: 3 });
  });

  it('merges with the group that follows when they touch', () => {
    const target = side([5, 7, 7, 8], [0, 1, 0, 1]);
    const group = { start: 1, end: 2 };

    expect(slideGroupDown(target, group)).toBe(true);
    expect(group).toEqual({ start: 2, end: 4 });
  });

  it('refuses when the lines differ', () => {
    const target = side([5, 7, 8], [0, 1, 0]);
    const group = { start: 1, end: 2 };

    expect(slideGroupDown(target, group)).toBe(false);
    expect(group).toEqual({ start: 1, end: 2 });
  });

  it('refuses at the end of the side', () => {
    const target = side([7, 7], [0, 1]);
    const group = { start: 1, end: 2 };

    expect(slideGroupDown(target, group)).toBe(false);
  });
});
