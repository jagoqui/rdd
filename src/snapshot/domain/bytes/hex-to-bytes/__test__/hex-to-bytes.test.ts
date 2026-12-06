import fc from 'fast-check';

import { hexToBytes } from '#snapshot/domain/bytes/hex-to-bytes/hex-to-bytes.ts';

describe('hexToBytes', () => {
  it('decodes pairs of hex digits', () => {
    expect(hexToBytes('000f10ff')).toEqual(new Uint8Array([0, 15, 16, 255]));
  });

  it('inverts the Node hex encoding for any bytes', () => {
    fc.assert(
      fc.property(fc.uint8Array(), (bytes) => {
        expect(hexToBytes(Buffer.from(bytes).toString('hex'))).toEqual(bytes);
      }),
    );
  });
});
