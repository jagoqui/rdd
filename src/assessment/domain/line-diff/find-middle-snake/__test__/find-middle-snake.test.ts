import { findMiddleSnake } from '#assessment/domain/line-diff/find-middle-snake/find-middle-snake.ts';

const ids = (...values: Array<number>): Int32Array => Int32Array.from(values);
const wholeRange = (oldIds: Int32Array, newIds: Int32Array) => ({
  oldStart: 0,
  oldEnd: oldIds.length,
  newStart: 0,
  newEnd: newIds.length,
});

describe('findMiddleSnake', () => {
  it('finds a snake of equal elements on both ends of the path', () => {
    const oldIds = ids(1, 2, 3, 4, 5, 6);
    const newIds = ids(1, 2, 9, 9, 5, 6);

    const snake = findMiddleSnake(oldIds, newIds, wholeRange(oldIds, newIds), { remaining: 1000 });

    expect(snake).toBeDefined();
    const length = (snake?.endOld ?? 0) - (snake?.startOld ?? 0);
    expect(snake?.endNew).toBe((snake?.startNew ?? 0) + length);
    for (let step = 0; step < length; step += 1) {
      expect(oldIds[(snake?.startOld ?? 0) + step]).toBe(newIds[(snake?.startNew ?? 0) + step]);
    }
  });

  it.each([
    ['odd distance', ids(1, 2, 3, 4), ids(1, 5, 3, 4, 6)],
    ['even distance', ids(1, 2, 3), ids(4, 2, 5)],
    ['nothing in common', ids(1, 2, 3), ids(4, 5, 6, 7)],
  ])('splits a %s problem inside the ranges', (_name, oldIds, newIds) => {
    const snake = findMiddleSnake(oldIds, newIds, wholeRange(oldIds, newIds), { remaining: 1000 });

    expect(snake).toBeDefined();
    expect(snake?.startOld).toBeGreaterThanOrEqual(0);
    expect(snake?.endOld).toBeLessThanOrEqual(oldIds.length);
    expect(snake?.endNew).toBeLessThanOrEqual(newIds.length);
  });

  it('works on a sub range', () => {
    const oldIds = ids(7, 1, 2, 3, 7);
    const newIds = ids(8, 1, 9, 3, 8);

    const snake = findMiddleSnake(
      oldIds,
      newIds,
      { oldStart: 1, oldEnd: 4, newStart: 1, newEnd: 4 },
      { remaining: 1000 },
    );

    expect(snake).toEqual({ startOld: 2, startNew: 1, endOld: 2, endNew: 1 });
  });

  it('gives up when the step budget runs out', () => {
    const oldIds = ids(1, 2, 3, 4);
    const newIds = ids(5, 6, 7, 8);
    const budget = { remaining: 3 };

    expect(findMiddleSnake(oldIds, newIds, wholeRange(oldIds, newIds), budget)).toBeUndefined();
  });
});
