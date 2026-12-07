import { createHash } from 'node:crypto';

import fc from 'fast-check';

import { fixDeltaHash } from '#review-capture/domain/correction/fix-delta-hash/fix-delta-hash.ts';

const referenceHash = (values: ReadonlyArray<string>): string => {
  const hash = createHash('sha256').update('rdd.fix-delta/v1\0');
  for (const value of values) {
    const bytes = Buffer.from(value, 'utf8');
    hash.update(`${bytes.length}\0`).update(bytes).update('\0');
  }
  return `sha256:${hash.digest('hex')}`;
};

const base = { identity: 'sha256:fix', paths: ['a.ts', 'b.ts'], fixFindingIds: ['f-1'] };

describe('fixDeltaHash', () => {
  it('hashes the identity, the path count, the paths and the fix finding ids as length-prefixed values', () => {
    expect(fixDeltaHash(base)).toBe(referenceHash(['sha256:fix', '2', 'a.ts', 'b.ts', 'f-1']));
  });

  it('is a sha256 digest', () => {
    expect(fixDeltaHash(base)).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it('counts UTF-8 bytes, not characters, in the length prefix', () => {
    expect(fixDeltaHash({ ...base, paths: ['ñ.ts'] })).toBe(referenceHash(['sha256:fix', '1', 'ñ.ts', 'f-1']));
  });

  it.each([
    ['the identity', { ...base, identity: 'sha256:other' }],
    ['a path', { ...base, paths: ['a.ts', 'c.ts'] }],
    ['the path order', { ...base, paths: ['b.ts', 'a.ts'] }],
    ['a fix finding id', { ...base, fixFindingIds: ['f-2'] }],
    ['the fix finding set', { ...base, fixFindingIds: [] }],
  ])('changes when %s changes', (_name, other) => {
    expect(fixDeltaHash(other)).not.toBe(fixDeltaHash(base));
  });

  it('keeps the boundary between paths and finding ids unambiguous', () => {
    const asPath = fixDeltaHash({ identity: 'i', paths: ['a', 'b'], fixFindingIds: [] });
    const asFinding = fixDeltaHash({ identity: 'i', paths: ['a'], fixFindingIds: ['b'] });

    expect(asPath).not.toBe(asFinding);
  });

  it('is deterministic and keeps path concatenations apart', () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), (left, right) => {
        const joined = fixDeltaHash({ identity: 'i', paths: [`${left}${right}`], fixFindingIds: [] });
        const split = fixDeltaHash({ identity: 'i', paths: [left, right], fixFindingIds: [] });

        expect(fixDeltaHash({ identity: 'i', paths: [left, right], fixFindingIds: [] })).toBe(split);
        expect(joined).not.toBe(split);
      }),
    );
  });
});
