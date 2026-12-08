import { RepositoryFeatureUnsupportedError } from '#snapshot/domain/refusal/repository-feature-unsupported-error/repository-feature-unsupported.error.ts';

describe('RepositoryFeatureUnsupportedError', () => {
  it('names the feature, the detail and the paths', () => {
    const error = new RepositoryFeatureUnsupportedError('filter', { paths: ['a', 'b'], detail: 'lfs' });

    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      name: 'RepositoryFeatureUnsupportedError',
      code: 'repository_feature_unsupported',
      feature: 'filter',
      paths: ['a', 'b'],
      detail: 'lfs',
      message: 'repository feature not supported: filter [lfs] (paths: a, b)',
    });
  });

  it('defaults to no paths and no detail', () => {
    const error = new RepositoryFeatureUnsupportedError('split-index');

    expect(error.message).toBe('repository feature not supported: split-index');
    expect(error.paths).toEqual([]);
    expect(error.detail).toBeUndefined();
  });
});
