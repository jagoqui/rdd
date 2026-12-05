// Content-addressed candidate identity (PRD I2, §9). The encoding mirrors the
// reference engine: a versioned domain tag terminated by NUL, then each value
// as `<decimal byte length>\0<bytes>\0`. Only the tag names are renamed.
import { createHash, type Hash } from 'node:crypto';

export const SNAPSHOT_DOMAIN = 'rdd.review-snapshot/v3';
export const PATHS_DOMAIN = 'rdd.paths/v1';

export type TargetKind = 'current-changes';

export interface SnapshotComponents {
  kind: TargetKind;
  baseTree: string;
  candidateTree: string;
  pathsDigest: string;
}

const NUL = new Uint8Array([0]);
const encoder = new TextEncoder();

function writeLengthPrefixed(hash: Hash, value: string): void {
  const bytes = encoder.encode(value);
  hash.update(String(bytes.length));
  hash.update(NUL);
  hash.update(bytes);
  hash.update(NUL);
}

function domainHash(domain: string): Hash {
  const hash = createHash('sha256');
  hash.update(domain);
  hash.update(NUL);
  return hash;
}

/** Callers pass paths already sorted by UTF-8 byte order (see `compareBytes`). */
export function pathsDigest(paths: readonly string[]): string {
  const hash = domainHash(PATHS_DOMAIN);
  for (const path of paths) {
    writeLengthPrefixed(hash, path);
  }
  return 'sha256:' + hash.digest('hex');
}

export function snapshotIdentity(components: SnapshotComponents): string {
  const hash = domainHash(SNAPSHOT_DOMAIN);
  for (const value of [components.kind, components.baseTree, components.candidateTree, components.pathsDigest]) {
    writeLengthPrefixed(hash, value);
  }
  return 'sha256:' + hash.digest('hex');
}

/** Byte-wise UTF-8 ordering, the order git and the reference (`sort.Strings`) use. */
export function compareBytes(left: string, right: string): number {
  return Buffer.compare(Buffer.from(left, 'utf8'), Buffer.from(right, 'utf8'));
}
