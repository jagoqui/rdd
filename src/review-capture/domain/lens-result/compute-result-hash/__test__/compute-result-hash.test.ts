import { createHash } from 'node:crypto';

import { computeResultHash } from '#review-capture/domain/lens-result/compute-result-hash/compute-result-hash.ts';

describe('computeResultHash', () => {
  it('hashes its own domain tag, a NUL and the canonical JSON', () => {
    const expected = createHash('sha256').update('rdd.lens-result/v1\0{"a":1}').digest('hex');

    expect(computeResultHash('{"a":1}')).toBe(`sha256:${expected}`);
  });

  it('is not the plain digest of the same bytes', () => {
    const plain = createHash('sha256').update('{"a":1}').digest('hex');

    expect(computeResultHash('{"a":1}')).not.toBe(`sha256:${plain}`);
  });
});
