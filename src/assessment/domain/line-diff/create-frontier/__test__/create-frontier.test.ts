import { createFrontier } from '#assessment/domain/line-diff/create-frontier/create-frontier.ts';

describe('createFrontier', () => {
  it('starts at zero on every diagonal', () => {
    const frontier = createFrontier(3);

    expect([-3, 0, 3].map(frontier.get)).toEqual([0, 0, 0]);
  });

  it('stores a reach per diagonal, negative diagonals included', () => {
    const frontier = createFrontier(2);

    frontier.set(-2, 7);
    frontier.set(2, 9);

    expect([frontier.get(-2), frontier.get(0), frontier.get(2)]).toEqual([7, 0, 9]);
  });

  it('rejects a diagonal outside the allowed distance', () => {
    const frontier = createFrontier(1);

    expect(() => frontier.get(3)).toThrow(RangeError);
  });
});
