import { findUnknownKey } from '#review-capture/domain/lens-result/find-unknown-key/find-unknown-key.ts';

describe('findUnknownKey', () => {
  it('returns the first key outside the allowed set', () => {
    expect(findUnknownKey({ a: 1, x: 2, y: 3 }, ['a', 'b'])).toBe('x');
  });

  it('returns nothing when every key is allowed', () => {
    expect(findUnknownKey({ a: 1 }, ['a', 'b'])).toBeUndefined();
    expect(findUnknownKey({}, [])).toBeUndefined();
  });

  it('treats an own __proto__ key as unknown', () => {
    const parsed = JSON.parse('{"__proto__":{}}');

    expect(findUnknownKey(parsed, ['a'])).toBe('__proto__');
  });
});
