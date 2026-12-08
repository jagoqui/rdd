import { hasOnlyKeys } from '#review-capture/domain/role-prompt/has-only-keys/has-only-keys.ts';

describe('hasOnlyKeys', () => {
  it('accepts a record whose keys are all allowed, even when some are absent', () => {
    expect(hasOnlyKeys({ a: 1 }, ['a', 'b'])).toBe(true);
    expect(hasOnlyKeys({}, ['a'])).toBe(true);
  });

  it('refuses a record with a key outside the allowed list', () => {
    expect(hasOnlyKeys({ a: 1, extra: 2 }, ['a'])).toBe(false);
  });
});
