import { indexTruncatedError } from '#snapshot/domain/git-index/index-truncated-error/index-truncated-error.ts';

describe('indexTruncatedError', () => {
  it('describes a truncated or corrupt index', () => {
    expect(indexTruncatedError()).toEqual(new Error('git index is truncated or corrupt'));
  });
});
