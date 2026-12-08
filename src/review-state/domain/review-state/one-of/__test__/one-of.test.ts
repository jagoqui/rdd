import { oneOf } from '#review-state/domain/review-state/one-of/one-of.ts';

describe('oneOf', () => {
  it('returns the matching option', () => {
    expect(oneOf(['a', 'b'], 'b')).toBe('b');
  });

  it.each(['c', 1, undefined, null])('returns undefined for %s', (value) => {
    expect(oneOf(['a', 'b'], value)).toBeUndefined();
  });
});
