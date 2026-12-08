import { hasPassiveImageSignature } from '#assessment/domain/passive-content/has-passive-image-signature/has-passive-image-signature.ts';
import { startsWithBytes } from '#assessment/domain/passive-content/starts-with-bytes/starts-with-bytes.ts';

vi.mock('#assessment/domain/passive-content/starts-with-bytes/starts-with-bytes.ts');

const fakeStartsWithBytes = (content: Uint8Array, prefix: Uint8Array): boolean =>
  prefix.every((byte, index) => content[index] === byte);
const ascii = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('hasPassiveImageSignature', () => {
  beforeEach(() => {
    vi.mocked(startsWithBytes).mockImplementation(fakeStartsWithBytes);
  });

  it.each([
    ['PNG', Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00)],
    ['JPEG', Uint8Array.of(0xff, 0xd8, 0xff, 0xe0)],
    ['GIF87a', ascii('GIF87a....')],
    ['GIF89a', ascii('GIF89a....')],
  ])('accepts the %s signature', (_, content) => {
    expect(hasPassiveImageSignature(content)).toBe(true);
  });

  it.each([
    ['text', ascii('prose\n')],
    ['an archive', ascii('PK\u0003\u0004payload')],
    ['a script', ascii('#!/bin/sh\n')],
    ['a truncated PNG signature', Uint8Array.of(0x89, 0x50, 0x4e, 0x47)],
    ['a GIF of another version', ascii('GIF88a')],
    ['empty content', new Uint8Array()],
  ])('refuses %s', (_, content) => {
    expect(hasPassiveImageSignature(content)).toBe(false);
  });
});
