import fc from 'fast-check';

import { compareBytes } from '#snapshot/domain/bytes/compare-bytes/compare-bytes.ts';

describe('compareBytes', () => {
  it('uses UTF-8 byte order like git, not UTF-16 code units', () => {
    expect(['z', 'ñ', 'a-b', 'a/b', 'a'].sort(compareBytes)).toEqual(['a', 'a-b', 'a/b', 'z', 'ñ']);
    expect(compareBytes('￿', '😀')).toBe(-1);
  });

  it('agrees with a byte-wise comparison of the UTF-8 encodings', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'grapheme' }), fc.string({ unit: 'grapheme' }), (left, right) => {
        expect(compareBytes(left, right)).toBe(Buffer.compare(Buffer.from(left), Buffer.from(right)));
      }),
    );
  });
});
