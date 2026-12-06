import { RepositoryLayoutError } from '#shared/domain/git-directory/repository-layout-error/repository-layout.error.ts';

describe('RepositoryLayoutError', () => {
  it('carries a stable code', () => {
    expect(new RepositoryLayoutError('bad layout')).toMatchObject({
      name: 'RepositoryLayoutError',
      code: 'repository_layout_invalid',
      message: 'bad layout',
    });
  });
});
