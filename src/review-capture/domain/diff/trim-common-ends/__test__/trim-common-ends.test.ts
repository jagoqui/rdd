import { trimCommonEnds } from '#review-capture/domain/diff/trim-common-ends/trim-common-ends.ts';

const ids = (...values: Array<number>): Int32Array => Int32Array.from(values);

describe('trimCommonEnds', () => {
  it('counts the shared prefix and suffix', () => {
    expect(trimCommonEnds(ids(1, 2, 3, 4, 5), ids(1, 2, 9, 4, 5))).toEqual({ prefix: 2, suffix: 2 });
  });

  it('never lets prefix and suffix overlap on identical input', () => {
    expect(trimCommonEnds(ids(1, 2, 3), ids(1, 2, 3))).toEqual({ prefix: 3, suffix: 0 });
  });

  it('does not count a suffix inside the prefix', () => {
    expect(trimCommonEnds(ids(1, 1), ids(1, 1, 1))).toEqual({ prefix: 2, suffix: 0 });
  });

  it('reports nothing for unrelated input', () => {
    expect(trimCommonEnds(ids(1), ids(2))).toEqual({ prefix: 0, suffix: 0 });
  });

  it('handles empty sides', () => {
    expect(trimCommonEnds(ids(), ids(1))).toEqual({ prefix: 0, suffix: 0 });
  });
});
