import { isBinaryContent } from '#assessment/domain/line-diff/is-binary-content/is-binary-content.ts';

describe('isBinaryContent', () => {
  it('treats empty and plain text as text', () => {
    expect(isBinaryContent(new Uint8Array())).toBe(false);
    expect(isBinaryContent(new TextEncoder().encode('hello\nworld\n'))).toBe(false);
  });

  it('detects a NUL byte inside the first 8000 bytes', () => {
    const content = new Uint8Array(8000).fill(0x61);
    content[7999] = 0;

    expect(isBinaryContent(content)).toBe(true);
  });

  it('ignores a NUL byte after the first 8000 bytes', () => {
    const content = new Uint8Array(8001).fill(0x61);
    content[8000] = 0;

    expect(isBinaryContent(content)).toBe(false);
  });
});
