import { isValidUtf8 } from '#assessment/domain/passive-content/is-valid-utf8/is-valid-utf8.ts';

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('isValidUtf8', () => {
  it.each([
    ['ascii prose', encode('prose\n')],
    ['multi-byte text', encode('café 中文 \u{1f600}')],
    ['a leading byte order mark', Uint8Array.of(0xef, 0xbb, 0xbf, 0x61)],
    ['empty content', new Uint8Array()],
  ])('accepts %s', (_, bytes) => {
    expect(isValidUtf8(bytes)).toBe(true);
  });

  it.each([
    ['a lone continuation byte', Uint8Array.of(0x61, 0x80)],
    ['bytes that are never UTF-8', Uint8Array.of(0xff, 0xfe)],
    ['a truncated sequence', Uint8Array.of(0xe4, 0xb8)],
    ['an overlong encoding', Uint8Array.of(0xc0, 0xaf)],
    ['an encoded surrogate', Uint8Array.of(0xed, 0xa0, 0x80)],
  ])('refuses %s', (_, bytes) => {
    expect(isValidUtf8(bytes)).toBe(false);
  });
});
