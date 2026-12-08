import { createHash } from 'node:crypto';

import { taggedDigest } from '#snapshot/domain/identity/tagged-digest/tagged-digest.ts';

const referenceDigest = (tag: string, values: ReadonlyArray<string>): string => {
  const hash = createHash('sha256');
  hash.update(`${tag}\0`);
  for (const value of values) {
    const bytes = Buffer.from(value, 'utf8');
    hash.update(String(bytes.length));
    hash.update(Buffer.from([0]));
    hash.update(bytes);
    hash.update(Buffer.from([0]));
  }
  return `sha256:${hash.digest('hex')}`;
};

describe('taggedDigest', () => {
  it('hashes the NUL-terminated tag and each value as <byte length>\\0<bytes>\\0', () => {
    const values = ['a/b.txt', 'ñ.txt', 'z'];

    expect(taggedDigest('rdd.paths/v1', values)).toBe(referenceDigest('rdd.paths/v1', values));
  });

  it('hashes only the tag when there are no values', () => {
    expect(taggedDigest('rdd.paths/v1', [])).toBe(referenceDigest('rdd.paths/v1', []));
  });

  it('counts UTF-8 bytes, not characters, in the length prefix', () => {
    expect(taggedDigest('t', ['ñ'])).not.toBe(taggedDigest('t', ['n']));
    expect(taggedDigest('t', ['ab', 'c'])).not.toBe(taggedDigest('t', ['a', 'bc']));
  });
});
