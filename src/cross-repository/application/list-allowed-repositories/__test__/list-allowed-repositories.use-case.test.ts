import { join } from 'node:path';

import { listAllowedRepositories } from '#cross-repository/application/list-allowed-repositories/list-allowed-repositories.use-case.ts';
import type { AllowedRootsPorts } from '#cross-repository/application/ports/allowed-roots-ports.port.ts';
import type { FileKind } from '#shared/domain/file-stat/file-stat.model.ts';

interface Tree {
  readonly kinds: Readonly<Record<string, FileKind>>;
  readonly children?: Readonly<Record<string, ReadonlyArray<string>>>;
  readonly links?: Readonly<Record<string, string>>;
}

// The fixture is spelled with `/`; the use case joins with the platform separator, so lookups ignore the separator.
const posix = (path: string): string => path.replaceAll('\\', '/');

const portsOver = (tree: Tree): AllowedRootsPorts => ({
  realpath: async (path) => {
    const resolved = tree.links?.[posix(path)] ?? path;
    if (tree.kinds[posix(resolved)] === undefined) {
      throw new Error('ENOENT');
    }
    return resolved;
  },
  readdir: async (path) => [...(tree.children?.[posix(path)] ?? [])],
  lstat: async (path) => {
    const kind = tree.kinds[posix(path)];
    return kind === undefined ? undefined : { kind };
  },
});

const tree: Tree = {
  kinds: {
    '/work': 'directory',
    '/work/alpha': 'directory',
    '/work/alpha/.git': 'directory',
    '/work/beta': 'directory',
    '/work/beta/.git': 'file',
    '/work/notes': 'directory',
    '/work/loose.txt': 'file',
    '/work/linked': 'symlink',
    '/work/.hidden': 'directory',
    '/work/.hidden/.git': 'directory',
    '/work/bad name': 'directory',
    '/work/bad name/.git': 'directory',
    '/solo': 'directory',
    '/solo/.git': 'directory',
  },
  children: { '/work': ['notes', 'beta', 'alpha', 'loose.txt', 'linked', '.hidden', 'bad name'] },
};

describe('listAllowedRepositories', () => {
  it('names the git worktrees one level below a root, sorted, skipping files, links and unsafe names', async () => {
    expect(await listAllowedRepositories(['/work'], portsOver(tree))).toEqual({
      kind: 'listed',
      repositories: [
        { name: 'alpha', root: join('/work', 'alpha') },
        { name: 'beta', root: join('/work', 'beta') },
      ],
    });
  });

  it('lists a root that is itself a worktree under its own name', async () => {
    expect(await listAllowedRepositories(['/solo'], portsOver(tree))).toEqual({
      kind: 'listed',
      repositories: [{ name: 'solo', root: '/solo' }],
    });
  });

  it('lists a repeated root once', async () => {
    const outcome = await listAllowedRepositories(['/solo', '/solo'], portsOver(tree));
    expect(outcome).toEqual({ kind: 'listed', repositories: [{ name: 'solo', root: '/solo' }] });
  });

  it('lists nothing for a root with no worktree', async () => {
    const outcome = await listAllowedRepositories(['/work/notes'], portsOver(tree));
    expect(outcome).toEqual({ kind: 'listed', repositories: [] });
  });

  it('refuses a root that cannot be resolved', async () => {
    expect(await listAllowedRepositories(['/missing'], portsOver(tree))).toEqual({
      kind: 'refused',
      reason: 'root_unavailable',
      detail: "allow-root '/missing' does not exist or cannot be resolved",
    });
  });

  it('refuses two different repositories that would share a name', async () => {
    const twin: Tree = {
      kinds: { ...tree.kinds, '/other': 'directory', '/other/alpha': 'directory', '/other/alpha/.git': 'directory' },
      children: { '/work': ['alpha'], '/other': ['alpha'] },
    };
    expect(await listAllowedRepositories(['/work', '/other'], portsOver(twin))).toEqual({
      kind: 'refused',
      reason: 'repository_name_collision',
      detail: `repositories '${join('/work', 'alpha')}' and '${join('/other', 'alpha')}' share the name 'alpha'`,
    });
  });

  it('does not refuse two unsafe names that merely look alike, because neither is published', async () => {
    const hidden: Tree = {
      kinds: {
        '/a': 'directory',
        '/a/.x': 'directory',
        '/a/.x/.git': 'directory',
        '/b': 'directory',
        '/b/.x': 'directory',
        '/b/.x/.git': 'directory',
      },
      children: { '/a': ['.x'], '/b': ['.x'] },
    };
    expect(await listAllowedRepositories(['/a', '/b'], portsOver(hidden))).toEqual({
      kind: 'listed',
      repositories: [],
    });
  });

  it('resolves a root given through a link to its real path', async () => {
    const linked: Tree = { ...tree, links: { '/via': '/solo' }, kinds: { ...tree.kinds, '/via': 'symlink' } };
    expect(await listAllowedRepositories(['/via'], portsOver(linked))).toEqual({
      kind: 'listed',
      repositories: [{ name: 'solo', root: '/solo' }],
    });
  });
});
