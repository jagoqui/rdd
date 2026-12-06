import fc from 'fast-check';

import { compareByteArrays } from '#snapshot/domain/bytes/compare-byte-arrays/compare-byte-arrays.ts';

const bytes = (...values: Array<number>): Uint8Array => new Uint8Array(values);

describe('compareByteArrays', () => {
  it('orders by the first differing byte, then by length', () => {
    expect(compareByteArrays(bytes(1, 2), bytes(1, 3))).toBe(-1);
    expect(compareByteArrays(bytes(2), bytes(1, 9))).toBe(1);
    expect(compareByteArrays(bytes(1), bytes(1, 0))).toBe(-1);
    expect(compareByteArrays(bytes(1, 0), bytes(1))).toBe(1);
    expect(compareByteArrays(bytes(7, 7), bytes(7, 7))).toBe(0);
  });

  it('agrees with Buffer.compare for any input', () => {
    fc.assert(
      fc.property(fc.uint8Array(), fc.uint8Array(), (left, right) => {
        expect(compareByteArrays(left, right)).toBe(Buffer.compare(left, right));
      }),
    );
  });
});
