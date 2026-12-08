import { toIsomorphicGitFs } from '#snapshot/infrastructure/isomorphic-git-fs/isomorphic-git-fs.adapter.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

const createFs = () =>
  createRepositoryFsMock({
    files: { '/f': 'text' },
    stats: { '/f': createFileStat({ mtimeSec: 2, mtimeNsec: 500_000, ctimeSec: 3, ctimeNsec: 0 }) },
    links: { '/l': 'target' },
    directories: { '/d': ['a'] },
  });

describe('toIsomorphicGitFs', () => {
  it('reads files as buffers or decoded strings', async () => {
    const { promises } = toIsomorphicGitFs(createFs());

    await expect(promises.readFile('/f')).resolves.toEqual(Buffer.from('text'));
    await expect(promises.readFile('/f', 'utf8')).resolves.toBe('text');
    await expect(promises.readFile('/f', { encoding: 'utf8' })).resolves.toBe('text');
    await expect(promises.readFile('/f', { encoding: 'not-an-encoding' })).resolves.toEqual(Buffer.from('text'));
    await expect(promises.readFile('/missing')).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('exposes stat data in the shape isomorphic-git expects', async () => {
    const { promises } = toIsomorphicGitFs(createFs());
    const stat = await promises.stat('/f');

    expect(stat).toMatchObject({
      mtimeMs: 2000.5,
      ctimeMs: 3000,
      mtimeSeconds: 2,
      mtimeNanoseconds: 500_000,
      size: 10,
    });
    expect([stat.isFile(), stat.isDirectory(), stat.isSymbolicLink()]).toEqual([true, false, false]);
    await expect(promises.lstat('/missing')).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('lists directories and maps missing ones to ENOENT', async () => {
    const fs = createFs();
    const { promises } = toIsomorphicGitFs(fs);

    await expect(promises.readdir('/d')).resolves.toEqual(['a']);
    await expect(promises.readdir('/missing')).rejects.toMatchObject({
      code: 'ENOENT',
      message: "ENOENT: no such file or directory, '/missing'",
    });
    fs.readdir.mockRejectedValueOnce(new Error('boom'));
    await expect(promises.readdir('/d')).rejects.toThrow('boom');
    await expect(promises.readlink?.('/l')).resolves.toBe('target');
  });

  it.each(['writeFile', 'mkdir', 'rmdir', 'unlink', 'symlink', 'chmod'] as const)('refuses %s', async (method) => {
    const { promises } = toIsomorphicGitFs(createFs());

    await expect(promises[method]?.('/x')).rejects.toMatchObject({ code: 'EROFS' });
  });
});
