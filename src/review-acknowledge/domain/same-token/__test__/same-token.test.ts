import { sameToken } from '#review-acknowledge/domain/same-token/same-token.ts';

describe('sameToken', () => {
  it('is true only for identical strings', () => {
    expect(sameToken('abc', 'abc')).toBe(true);
    expect(sameToken('abc', 'abd')).toBe(false);
    expect(sameToken('abc', 'abcd')).toBe(false);
    expect(sameToken('', '')).toBe(true);
  });
});
