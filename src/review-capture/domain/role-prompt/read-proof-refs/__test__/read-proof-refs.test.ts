import { readProofRefs } from '#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts';

describe('readProofRefs', () => {
  it('answers a non-empty list of concrete references', () => {
    expect(readProofRefs(['src/a.ts:1 reads it', 'src/b.ts:2'])).toEqual(['src/a.ts:1 reads it', 'src/b.ts:2']);
  });

  it.each([undefined, null, 'text', {}, [], [1], ['ok', 2], ['n/a'], ['ok', '  '], ['TODO']])('refuses %j', (value) => {
    expect(readProofRefs(value)).toBeUndefined();
  });
});
