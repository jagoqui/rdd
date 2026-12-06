import { createHash } from 'node:crypto';

const NUL = new Uint8Array([0]);
const encoder = new TextEncoder();

export const taggedDigest = (domain: string, values: ReadonlyArray<string>): string => {
  const hash = createHash('sha256').update(domain).update(NUL);
  for (const value of values) {
    const bytes = encoder.encode(value);
    hash.update(String(bytes.byteLength)).update(NUL).update(bytes).update(NUL);
  }
  return `sha256:${hash.digest('hex')}`;
};
