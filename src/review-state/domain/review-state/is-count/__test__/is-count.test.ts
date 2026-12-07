import { isCount } from '#review-state/domain/review-state/is-count/is-count.ts';

describe('isCount', () => {
  it.each([0, 1, 42])('accepts the non-negative integer %s', (value) => {
    expect(isCount(value)).toBe(true);
  });

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '1', null, undefined])('rejects %s', (value) => {
    expect(isCount(value)).toBe(false);
  });
});
