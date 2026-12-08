import fc from 'fast-check';

import { canonicalJson } from '#review-capture/domain/role-prompt/canonical-json/canonical-json.ts';

describe('canonicalJson', () => {
  it('sorts object keys at every depth and keeps array order', () => {
    expect(canonicalJson({ b: 1, a: { d: [3, 2], c: null } })).toBe('{"a":{"c":null,"d":[3,2]},"b":1}');
  });

  it('is independent of key insertion order', () => {
    expect(canonicalJson({ x: 1, y: 2 })).toBe(canonicalJson({ y: 2, x: 1 }));
  });

  it('is idempotent over parsed output', () => {
    fc.assert(
      fc.property(fc.jsonValue(), (value) => {
        const once = canonicalJson(value);

        expect(canonicalJson(JSON.parse(once))).toBe(once);
      }),
    );
  });
});
