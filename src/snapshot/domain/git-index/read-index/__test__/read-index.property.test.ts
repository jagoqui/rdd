import fc from 'fast-check';

import type { IndexEntry, IndexVersion } from '#snapshot/domain/git-index/git-index.model.ts';
import { readIndex } from '#snapshot/domain/git-index/read-index/read-index.ts';
import { buildIndexBytes } from '#testing/fixtures/git-index-bytes/build-index-bytes.fixture.ts';
import type { IndexBytesSpec, IndexEntrySpec } from '#testing/fixtures/git-index-bytes/git-index-bytes.model.ts';

const segment = fc.stringMatching(/^[a-zñü0-9._-]{1,12}$/);
const pathArbitrary = fc.array(segment, { minLength: 1, maxLength: 4 }).map((parts) => parts.join('/'));
const entryArbitrary = (version: IndexVersion): fc.Arbitrary<IndexEntrySpec> =>
  fc.record({
    path: pathArbitrary,
    oid: fc.uint8Array({ minLength: 20, maxLength: 20 }).map((bytes) => Buffer.from(bytes).toString('hex')),
    stage: fc.integer({ min: 0, max: 3 }),
    assumeValid: fc.boolean(),
    skipWorktree: version === 2 ? fc.constant(false) : fc.boolean(),
    intentToAdd: version === 2 ? fc.constant(false) : fc.boolean(),
    mtimeSec: fc.nat(),
  });
const specArbitrary = fc
  .constantFrom<IndexVersion>(2, 3, 4)
  .chain((version) =>
    fc.record({ version: fc.constant(version), entries: fc.array(entryArbitrary(version), { maxLength: 12 }) }),
  )
  .map((spec) => ({
    ...spec,
    entries: [...spec.entries].sort((a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path))),
  }));

const pick = ({ path, oid, stage, assumeValid, skipWorktree, intentToAdd, mtimeSec }: IndexEntry): IndexEntrySpec => ({
  path,
  oid,
  stage,
  assumeValid,
  skipWorktree,
  intentToAdd,
  mtimeSec,
});

const readsBackEverySpec = (spec: IndexBytesSpec): void => {
  const index = readIndex(
    buildIndexBytes({ ...spec, extensions: [{ signature: 'TREE', payload: new Uint8Array([1]) }] }),
  );

  expect(index.version).toBe(spec.version);
  expect(index.ignoredExtensions).toEqual(['TREE']);
  expect(index.entries.map(pick)).toEqual(spec.entries);
};

const rejectsTruncation = (spec: IndexBytesSpec, cut: number): void => {
  const bytes = buildIndexBytes(spec);
  const truncated = bytes.subarray(0, 12 + (cut % (bytes.length - 32)));

  expect(() => readIndex(truncated)).toThrow();
};

describe('readIndex properties', () => {
  it('reads back every entry written in any supported version', () => {
    fc.assert(fc.property(specArbitrary, readsBackEverySpec));
  });

  it('never accepts a truncated index silently', () => {
    fc.assert(
      fc.property(
        specArbitrary.filter((spec) => spec.entries.length > 0),
        fc.nat(),
        rejectsTruncation,
      ),
    );
  });
});
