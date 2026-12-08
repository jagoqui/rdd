import { isBinaryContent } from '#review-capture/domain/diff/is-binary-content/is-binary-content.ts';

describe('isBinaryContent', () => {
  it('flags a NUL byte inside the first 8000 bytes', () => {
    const bytes = new Uint8Array(8000).fill(97);
    bytes[7999] = 0;

    expect(isBinaryContent(bytes)).toBe(true);
  });

  it('ignores a NUL byte past the first 8000 bytes, like git', () => {
    const bytes = new Uint8Array(8001).fill(97);
    bytes[8000] = 0;

    expect(isBinaryContent(bytes)).toBe(false);
  });

  it('accepts text and empty content', () => {
    expect(isBinaryContent(new TextEncoder().encode('plain text\n'))).toBe(false);
    expect(isBinaryContent(new Uint8Array())).toBe(false);
  });
});
