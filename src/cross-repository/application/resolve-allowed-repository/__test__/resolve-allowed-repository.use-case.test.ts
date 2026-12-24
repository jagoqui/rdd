import { join } from 'node:path';

import { listAllowedRepositories } from '#cross-repository/application/list-allowed-repositories/list-allowed-repositories.use-case.ts';
import type { AllowedRootsPorts } from '#cross-repository/application/ports/allowed-roots-ports.port.ts';
import { resolveAllowedRepository } from '#cross-repository/application/resolve-allowed-repository/resolve-allowed-repository.use-case.ts';
import type { FileKind } from '#shared/domain/file-stat/file-stat.model.ts';

// The fixture is spelled with `/`; the use case joins with the platform separator, so lookups ignore the separator.
const posix = (path: string): string => path.replaceAll('\\', '/');

const make = (kinds: Record<string, FileKind>, links: Record<string, string> = {}): AllowedRootsPorts => ({
  realpath: async (path) => {
    const resolved = links[posix(path)] ?? path;
    if (kinds[posix(resolved)] === undefined) {
      throw new Error('ENOENT');
    }
    return resolved;
  },
  readdir: async (path) => (path === '/work' ? ['alpha'] : []),
  lstat: async (path) => {
    const kind = kinds[posix(path)];
    return kind === undefined ? undefined : { kind };
  },
});

// Answers like `inner` until the listing is done, then fails realpath for one path: a directory that vanished or
// became unreadable between the listing and the re-resolution.
const failingAfterListing = async (inner: AllowedRootsPorts, path: string): Promise<AllowedRootsPorts> => {
  let listingCalls = 0;
  await listAllowedRepositories(['/work'], {
    ...inner,
    realpath: (target) => {
      listingCalls += posix(target) === path ? 1 : 0;
      return inner.realpath(target);
    },
  });
  let calls = 0;
  return {
    ...inner,
    realpath: (target) => {
      calls += posix(target) === path ? 1 : 0;
      return posix(target) === path && calls > listingCalls
        ? Promise.reject(new Error('EACCES'))
        : inner.realpath(target);
    },
  };
};

const base: Record<string, FileKind> = {
  '/work': 'directory',
  '/work/alpha': 'directory',
  '/work/alpha/.git': 'directory',
};

describe('resolveAllowedRepository', () => {
  it('resolves a published name to the canonical root of that repository', async () => {
    expect(await resolveAllowedRepository('alpha', ['/work'], make(base))).toEqual({
      kind: 'resolved',
      name: 'alpha',
      root: join('/work', 'alpha'),
    });
  });

  it('refuses a name the server does not publish, without echoing a path', async () => {
    expect(await resolveAllowedRepository('/etc', ['/work'], make(base))).toEqual({
      kind: 'refused',
      reason: 'repository_unknown',
      detail: "no allowed repository is named '/etc'",
    });
  });

  it('refuses when the repository now resolves outside every root', async () => {
    const moved: Record<string, FileKind> = { ...base, '/elsewhere': 'directory', '/elsewhere/.git': 'directory' };
    const ports = make(moved, { '/work/alpha': '/elsewhere' });
    expect(await resolveAllowedRepository('alpha', ['/work'], ports)).toEqual({
      kind: 'refused',
      reason: 'root_escape',
      detail: "repository 'alpha' resolves outside the allowed roots",
    });
  });

  it('does not publish a directory that is not a git worktree', async () => {
    const plain: Record<string, FileKind> = { '/work': 'directory', '/work/alpha': 'directory' };
    expect(await resolveAllowedRepository('alpha', ['/work'], make(plain))).toEqual({
      kind: 'refused',
      reason: 'repository_unknown',
      detail: "no allowed repository is named 'alpha'",
    });
  });

  it('passes a roots refusal through', async () => {
    expect(await resolveAllowedRepository('alpha', ['/missing'], make(base))).toMatchObject({
      kind: 'refused',
      reason: 'root_unavailable',
    });
  });

  it.each(['/work/alpha', '/work'])('refuses when %s can no longer be resolved after the listing', async (path) => {
    const ports = await failingAfterListing(make(base), path);
    expect(await resolveAllowedRepository('alpha', ['/work'], ports)).toEqual({
      kind: 'refused',
      reason: 'root_escape',
      detail: "repository 'alpha' resolves outside the allowed roots",
    });
  });
});
