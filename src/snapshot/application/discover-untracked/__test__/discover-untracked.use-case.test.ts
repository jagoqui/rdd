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
