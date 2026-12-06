import { startsWithBytes } from '#assessment/domain/passive-content/starts-with-bytes/starts-with-bytes.ts';

describe('startsWithBytes', () => {
  it('accepts content that opens with the prefix', () => {
    expect(startsWithBytes(Uint8Array.of(1, 2, 3), Uint8Array.of(1, 2))).toBe(true);
  });

  it('accepts content equal to the prefix', () => {
    expect(startsWithBytes(Uint8Array.of(1, 2), Uint8Array.of(1, 2))).toBe(true);
  });

  it('refuses content that differs inside the prefix', () => {
    expect(startsWithBytes(Uint8Array.of(1, 9, 3), Uint8Array.of(1, 2))).toBe(false);
  });

  it('refuses content shorter than the prefix', () => {
    expect(startsWithBytes(Uint8Array.of(1), Uint8Array.of(1, 2))).toBe(false);
  });
});
