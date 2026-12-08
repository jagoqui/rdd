import { hasInterpreterDirective } from '#assessment/domain/passive-content/has-interpreter-directive/has-interpreter-directive.ts';
import { startsWithBytes } from '#assessment/domain/passive-content/starts-with-bytes/starts-with-bytes.ts';

vi.mock('#assessment/domain/passive-content/starts-with-bytes/starts-with-bytes.ts');

const fakeStartsWithBytes = (content: Uint8Array, prefix: Uint8Array): boolean =>
  prefix.every((byte, index) => content[index] === byte);
const ascii = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('hasInterpreterDirective', () => {
  beforeEach(() => {
    vi.mocked(startsWithBytes).mockImplementation(fakeStartsWithBytes);
  });

  it.each([
    ['a shebang', ascii('#!/bin/sh\necho hi\n')],
    ['a shebang after a byte order mark', Uint8Array.of(0xef, 0xbb, 0xbf, 0x23, 0x21, 0x2f)],
    ['a bare shebang marker', ascii('#!')],
  ])('detects %s', (_, content) => {
    expect(hasInterpreterDirective(content)).toBe(true);
  });

  it.each([
    ['a heading', ascii('# Title\n')],
    ['a marker that is not at the start', ascii('\n#!/bin/sh\n')],
    ['a lone hash', ascii('#')],
    ['a byte order mark followed by prose', Uint8Array.of(0xef, 0xbb, 0xbf, 0x61)],
    ['two byte order marks before a shebang', Uint8Array.of(0xef, 0xbb, 0xbf, 0xef, 0xbb, 0xbf, 0x23, 0x21)],
    ['empty content', new Uint8Array()],
  ])('ignores %s', (_, content) => {
    expect(hasInterpreterDirective(content)).toBe(false);
  });
});
