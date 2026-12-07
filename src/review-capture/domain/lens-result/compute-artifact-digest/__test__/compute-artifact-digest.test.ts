import { createHash } from 'node:crypto';

import { computeArtifactDigest } from '#review-capture/domain/lens-result/compute-artifact-digest/compute-artifact-digest.ts';

describe('computeArtifactDigest', () => {
  it('is the sha256 of the raw UTF-8 bytes', () => {
    const raw = 'review complete\n{"a":"é"}';

    expect(computeArtifactDigest(raw)).toBe(
      `sha256:${createHash('sha256').update(Buffer.from(raw, 'utf8')).digest('hex')}`,
    );
  });

  it('changes with a single byte of the raw output', () => {
    expect(computeArtifactDigest('a')).not.toBe(computeArtifactDigest('a '));
  });
});
