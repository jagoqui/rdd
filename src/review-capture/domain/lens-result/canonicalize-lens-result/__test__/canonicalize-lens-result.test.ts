import fc from 'fast-check';

import { canonicalizeLensResult } from '#review-capture/domain/lens-result/canonicalize-lens-result/canonicalize-lens-result.ts';

describe('canonicalizeLensResult', () => {
  it('sorts object keys at every depth and keeps array order', () => {
    expect(canonicalizeLensResult({ b: 1, a: { d: [{ z: 1, y: 2 }, 3], c: null } })).toBe(
      '{"a":{"c":null,"d":[{"y":2,"z":1},3]},"b":1}',
    );
  });

  it('is independent of key insertion order', () => {
    expect(canonicalizeLensResult({ a: 1, b: { x: 1, y: 2 } })).toBe(
      canonicalizeLensResult({ b: { y: 2, x: 1 }, a: 1 }),
    );
  });

  it('keeps a __proto__ key as plain data', () => {
    const parsed: unknown = JSON.parse('{"__proto__":{"polluted":true},"a":1}');

    expect(canonicalizeLensResult(parsed)).toBe('{"__proto__":{"polluted":true},"a":1}');
    expect(Object.hasOwn({}, 'polluted')).toBe(false);
  });

  it('keeps scalars as they are', () => {
    expect(canonicalizeLensResult('text')).toBe('"text"');
    expect(canonicalizeLensResult(null)).toBe('null');
  });

  it('is idempotent over any JSON value', () => {
    fc.assert(
      fc.property(fc.jsonValue(), (value) => {
        const once = canonicalizeLensResult(value);
        expect(canonicalizeLensResult(JSON.parse(once))).toBe(once);
      }),
    );
  });

  it('does not depend on the key order of any object', () => {
    fc.assert(
      fc.property(fc.dictionary(fc.string(), fc.jsonValue()), (record) => {
        const reversed = Object.fromEntries(Object.entries(record).reverse());
        expect(canonicalizeLensResult(reversed)).toBe(canonicalizeLensResult(record));
      }),
    );
  });
});
