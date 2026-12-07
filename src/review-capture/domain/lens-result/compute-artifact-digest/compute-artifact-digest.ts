import { createHash } from 'node:crypto';

export const computeArtifactDigest = (raw: string): string =>
  `sha256:${createHash('sha256').update(Buffer.from(raw, 'utf8')).digest('hex')}`;
