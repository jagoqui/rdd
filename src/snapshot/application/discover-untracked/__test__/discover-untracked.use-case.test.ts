import { join } from 'node:path';

import { discoverUntracked } from '#snapshot/application/discover-untracked/discover-untracked.use-case.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

const file = createFileStat({ kind: 'file' });

describe('discoverUntracked', () => {
  it('skips an entry that vanishes between readdir and lstat', async () => {
    const fs = createRepositoryFsMock({
      directories: { '/w': ['gone.txt', 'kept.txt'] },
      stats: { [join('/w', 'kept.txt')]: file },
    });

    await expect(
      discoverUntracked({ fs, worktree: '/w', commonDir: '/w/.git', trackedPaths: new Set() }),
    ).resolves.toEqual(['kept.txt']);
  });

  it('never lists the .git entry', async () => {
    const fs = createRepositoryFsMock({
      directories: { '/w': ['.git', 'a.txt'] },
      stats: { [join('/w', 'a.txt')]: file, [join('/w', '.git')]: file },
    });

    await expect(
      discoverUntracked({ fs, worktree: '/w', commonDir: '/w/.git', trackedPaths: new Set() }),
    ).resolves.toEqual(['a.txt']);
  });
});

describe('discoverUntracked pruning', () => {
  it('never reads the entries of an ignored directory', async () => {
    const fs = createRepositoryFsMock({
      files: { [join('/w', '.gitignore')]: 'node_modules/\n' },
      directories: { '/w': ['.gitignore', 'node_modules', 'src'], '/w/src': ['a.ts'] },
      stats: {
        [join('/w', '.gitignore')]: file,
        [join('/w', 'node_modules')]: createFileStat({ kind: 'directory' }),
        [join('/w', 'src')]: createFileStat({ kind: 'directory' }),
        [join('/w', 'src', 'a.ts')]: file,
      },
    });

    await expect(
      discoverUntracked({ fs, worktree: '/w', commonDir: '/w/.git', trackedPaths: new Set() }),
    ).resolves.toEqual(['.gitignore', 'src/a.ts']);
    expect(fs.readdir).not.toHaveBeenCalledWith(join('/w', 'node_modules'));
  });
});

const denied = (code: string): Error => Object.assign(new Error(code), { code });

describe('discoverUntracked over unreadable entries', () => {
  const base = () =>
    createRepositoryFsMock({
      directories: { '/w': ['locked', 'a.txt'], '/w/locked': [] },
      stats: {
        [join('/w', 'locked')]: createFileStat({ kind: 'directory' }),
        [join('/w', 'a.txt')]: file,
      },
    });

  it('skips a directory it cannot list, as git does with a warning', async () => {
    const fs = base();
    const readdir = fs.readdir.bind(fs);
    const answers = {
      ...fs,
      readdir: async (path: string) =>
        path === join('/w', 'locked') ? Promise.reject(denied('EACCES')) : readdir(path),
    };

    await expect(
      discoverUntracked({ fs: answers, worktree: '/w', commonDir: '/w/.git', trackedPaths: new Set() }),
    ).resolves.toEqual(['a.txt']);
  });

  it('treats a .gitignore it cannot read as absent', async () => {
    const fs = base();
    const readFileIfExists = fs.readFileIfExists.bind(fs);
    const answers = {
      ...fs,
      readFileIfExists: async (path: string) =>
        path === join('/w', '.gitignore') ? Promise.reject(denied('EISDIR')) : readFileIfExists(path),
    };

    await expect(
      discoverUntracked({ fs: answers, worktree: '/w', commonDir: '/w/.git', trackedPaths: new Set() }),
    ).resolves.toEqual(['a.txt']);
  });

  it('does not swallow an error that is not an access problem', async () => {
    const fs = base();
    const answers = { ...fs, readdir: async () => Promise.reject(denied('EIO')) };

    await expect(
      discoverUntracked({ fs: answers, worktree: '/w', commonDir: '/w/.git', trackedPaths: new Set() }),
    ).rejects.toThrow('EIO');
  });
});

describe('discoverUntracked canonical paths', () => {
  it.each([
    ['a backslash', 'back\\slash.txt'],
    ['a name that is not valid UTF-8', 'bad�.txt'],
  ])('refuses a file whose name holds %s', async (_name, name) => {
    const fs = createRepositoryFsMock({
      directories: { '/w': [name] },
      stats: { [join('/w', name)]: file },
    });

    await expect(
      discoverUntracked({ fs, worktree: '/w', commonDir: '/w/.git', trackedPaths: new Set() }),
    ).rejects.toMatchObject({ reason: 'path_not_canonical' });
  });
});

describe('discoverUntracked linked worktrees on a file system that cannot canonicalize', () => {
  const linkedWorktree = () =>
    createRepositoryFsMock({
      files: { [join('/w', '.git', 'worktrees', 'wt', 'gitdir')]: '/w/wt/.git\n' },
      directories: { '/w': ['wt'], [join('/w', '.git', 'worktrees')]: ['wt'] },
      stats: {
        [join('/w', '.git', 'worktrees')]: createFileStat({ kind: 'directory' }),
        [join('/w', 'wt')]: createFileStat({ kind: 'directory' }),
        [join('/w', 'wt', '.git')]: file,
      },
    });
  const request = { worktree: '/w', commonDir: '/w/.git', trackedPaths: new Set<string>() };

  it('compares the registered path as given when the file system has no realpath', async () => {
    await expect(discoverUntracked({ fs: linkedWorktree(), ...request })).resolves.toEqual([]);
  });

  it('compares the registered path as given when realpath does not know it', async () => {
    const fs = { ...linkedWorktree(), realpath: vi.fn(async () => undefined) };

    await expect(discoverUntracked({ fs, ...request })).resolves.toEqual([]);
  });
});
