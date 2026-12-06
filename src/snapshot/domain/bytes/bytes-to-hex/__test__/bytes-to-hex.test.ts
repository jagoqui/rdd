import fc from 'fast-check';

import { bytesToHex } from '#snapshot/domain/bytes/bytes-to-hex/bytes-to-hex.ts';

describe('bytesToHex', () => {
  it('encodes every byte as two lowercase hex digits', () => {
    expect(bytesToHex(new Uint8Array([0, 15, 16, 255]))).toBe('000f10ff');
    expect(bytesToHex(new Uint8Array())).toBe('');
  });

  it('matches the Node hex encoding for any bytes', () => {
    fc.assert(fc.property(fc.uint8Array(), (bytes) => bytesToHex(bytes) === Buffer.from(bytes).toString('hex')));
  });
});
