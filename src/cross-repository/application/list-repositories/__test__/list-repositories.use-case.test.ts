import { listRepositories } from '#cross-repository/application/list-repositories/list-repositories.use-case.ts';
import type { AllowedRootsPorts } from '#cross-repository/application/ports/allowed-roots-ports.port.ts';
import type { FileKind } from '#shared/domain/file-stat/file-stat.model.ts';

const kinds: Record<string, FileKind> = {
  '/work': 'directory',
  '/work/alpha': 'directory',
  '/work/alpha/.git': 'directory',
  '/work/beta': 'directory',
  '/work/beta/.git': 'directory',
};

const ports: AllowedRootsPorts = {
  realpath: async (path) => {
    if (kinds[path] === undefined) {
      throw new Error('ENOENT');
    }
    return path;
  },
  readdir: async (path) => (path === '/work' ? ['beta', 'alpha'] : []),
  lstat: async (path) => (kinds[path] === undefined ? undefined : { kind: kinds[path] }),
};

describe('listRepositories', () => {
  it('reports the published names, sorted, and never a host path', async () => {
    const outcome = await listRepositories(['/work'], ports);

    expect(outcome).toEqual({
      kind: 'listed',
      wire: {
        schema: 'rdd.review-repositories/v1',
        operation: 'review/list-repositories',
        repositories: [{ name: 'alpha' }, { name: 'beta' }],
      },
    });
    expect(JSON.stringify(outcome)).not.toContain('/work');
  });

  it('reports an empty list when no root was allowed', async () => {
    expect(await listRepositories([], ports)).toEqual({
      kind: 'listed',
      wire: { schema: 'rdd.review-repositories/v1', operation: 'review/list-repositories', repositories: [] },
    });
  });

  it('passes a roots refusal through', async () => {
    expect(await listRepositories(['/missing'], ports)).toMatchObject({
      kind: 'refused',
      reason: 'root_unavailable',
    });
  });
});
