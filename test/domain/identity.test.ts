import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';

import { pathsDigest, snapshotIdentity, type SnapshotComponents } from '../../src/domain/identity.ts';

// Independent transcription of the reference encoding: tag, then for each
// value `<decimal byte length>\0<bytes>\0`.
function referenceDigest(tag: string, values: string[]): string {
  const hash = createHash('sha256');
  hash.update(tag + '\0');
  for (const value of values) {
    const bytes = Buffer.from(value, 'utf8');
    hash.update(String(bytes.length));
    hash.update(Buffer.from([0]));
    hash.update(bytes);
    hash.update(Buffer.from([0]));
  }
  return 'sha256:' + hash.digest('hex');
}

test('paths digest uses the rdd.paths/v1 domain over byte-sorted paths', () => {
  const paths = ['a/b.txt', 'ñ.txt', 'z'];
  assert.equal(pathsDigest(paths), referenceDigest('rdd.paths/v1', paths));
});

test('paths digest of no paths is the bare domain tag', () => {
  assert.equal(pathsDigest([]), referenceDigest('rdd.paths/v1', []));
});

test('snapshot identity uses the rdd.review-snapshot/v3 domain with kind, base, candidate and paths digest', () => {
  const components: SnapshotComponents = {
    kind: 'current-changes',
    baseTree: '4b825dc642cb6eb9a060e54bf8d69288fbee4904',
    candidateTree: '8c3c7fbcd903744b20fd7567a1fcefa99133b5bc',
    pathsDigest: pathsDigest(['README.md']),
  };
  assert.equal(
    snapshotIdentity(components),
    referenceDigest('rdd.review-snapshot/v3', [components.kind, components.baseTree, components.candidateTree, components.pathsDigest]),
  );
});
