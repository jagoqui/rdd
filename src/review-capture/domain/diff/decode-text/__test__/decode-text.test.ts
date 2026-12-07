import { decodeText } from '#review-capture/domain/diff/decode-text/decode-text.ts';

describe('decodeText', () => {
  it('decodes UTF-8 text', () => {
    expect(decodeText(new TextEncoder().encode('añb\n'))).toBe('añb\n');
  });

  it('keeps the byte order mark so the patch carries the exact bytes', () => {
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x61]))).toBe('﻿a');
  });

  it('returns undefined for bytes that are not valid UTF-8', () => {
    expect(decodeText(new Uint8Array([0x61, 0xff, 0x62]))).toBeUndefined();
  });
});
