import { join } from 'node:path';

import { createLeadingDirectoryCheck } from '#snapshot/application/leading-directory-check/leading-directory-check.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

const directory = createFileStat({ kind: 'directory' });

describe('createLeadingDirectoryCheck', () => {
  it('accepts top-level paths without any lstat', async () => {
    const fs = createRepositoryFsMock();

    await expect(createLeadingDirectoryCheck(fs, '/w')('top.txt')).resolves.toBe(true);
    expect(fs.lstat).not.toHaveBeenCalled();
  });

  it('accepts a path whose leading directories are real and caches each check', async () => {
    const fs = createRepositoryFsMock({ stats: { [join('/w', 'a')]: directory, [join('/w', 'a', 'b')]: directory } });
    const check = createLeadingDirectoryCheck(fs, '/w');

    await expect(check('a/b/c.txt')).resolves.toBe(true);
    await expect(check('a/b/d.txt')).resolves.toBe(true);
    expect(fs.lstat).toHaveBeenCalledTimes(2);
  });

  it('rejects a path under a symlinked or missing directory', async () => {
    const fs = createRepositoryFsMock({ stats: { [join('/w', 'link')]: createFileStat({ kind: 'symlink' }) } });
    const check = createLeadingDirectoryCheck(fs, '/w');

    await expect(check('link/x.txt')).resolves.toBe(false);
    await expect(check('missing/x.txt')).resolves.toBe(false);
  });
});
