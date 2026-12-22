import { parseTarget } from '#review-state/domain/review-state/parse-target/parse-target.ts';

const valid = {
  kind: 'current-changes',
  baseTree: 'a'.repeat(40),
  candidateTree: 'b'.repeat(40),
  identity: 'sha256:id',
  pathsDigest: 'sha256:paths',
};

describe('parseTarget', () => {
  it('parses a current-changes target without a base ref', () => {
    expect(parseTarget(valid)).toEqual(valid);
  });

  it('keeps the base ref of a base-diff target', () => {
    const target = { ...valid, kind: 'base-diff', baseRef: 'origin/main' };

    expect(parseTarget(target)).toEqual(target);
  });

  it('accepts a fix-diff target, which a bounded correction freezes', () => {
    const target = { ...valid, kind: 'fix-diff' };

    expect(parseTarget(target)).toEqual(target);
  });

  it('drops unknown members', () => {
    expect(parseTarget({ ...valid, extra: 1 })).toEqual(valid);
  });

  it.each([
    ['not an object', null],
    ['an array', []],
    ['an unknown kind', { ...valid, kind: 'staged' }],
    ['a missing base tree', { ...valid, baseTree: undefined }],
    ['a non-text candidate tree', { ...valid, candidateTree: 1 }],
    ['a missing identity', { ...valid, identity: undefined }],
    ['a non-text paths digest', { ...valid, pathsDigest: {} }],
    ['a non-text base ref', { ...valid, baseRef: 3 }],
  ])('rejects %s', (_label, value) => {
    expect(parseTarget(value)).toBeUndefined();
  });
});

describe('parseTarget projection', () => {
  it('keeps the staged projection', () => {
    const target = { ...valid, projection: 'staged' };

    expect(parseTarget(target)).toEqual(target);
  });

  it('normalizes an explicit workspace projection to an absent one, as stored records never carry it', () => {
    expect(parseTarget({ ...valid, projection: 'workspace' })).toEqual(valid);
  });

  it.each([
    ['an unknown projection', 'overlay'],
    ['a non-text projection', 3],
  ])('rejects %s', (_name, projection) => {
    expect(parseTarget({ ...valid, projection })).toBeUndefined();
  });
});
