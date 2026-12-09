import { resolve } from 'node:path';

import { followSymlinks } from '#shared/infrastructure/git-directory/follow-symlinks/follow-symlinks.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import type { InMemoryFsContent } from '#testing/mocks/in-memory-fs-content.model.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

const symlink = createFileStat({ kind: 'symlink' });
const directory = createFileStat({ kind: 'directory' });
const file = createFileStat({ kind: 'file' });
const follow = (path: string, content: InMemoryFsContent) => followSymlinks(createRepositoryFsMock(content), path);

describe('followSymlinks', () => {
  it('answers the path and its stat when it is not a symbolic link, and undefined when it is absent', async () => {
    await expect(follow('/a/dir', { stats: { '/a/dir': directory } })).resolves.toEqual({
      path: '/a/dir',
      stat: directory,
    });
    await expect(follow('/a/file', { stats: { '/a/file': file } })).resolves.toEqual({ path: '/a/file', stat: file });
    await expect(follow('/a/none', {})).resolves.toBeUndefined();
  });

  it('follows an absolute link, a relative link and a chain of links to the final entry', async () => {
    const stats = { '/w/.git': symlink, '/w/hop': symlink, '/real/git': directory, '/other': directory };

    await expect(follow('/w/.git', { stats, links: { '/w/.git': '/real/git' } })).resolves.toEqual({
      path: resolve('/real/git'),
      stat: directory,
    });
    await expect(follow('/w/.git', { stats, links: { '/w/.git': '../real/git' } })).resolves.toEqual({
      path: resolve('/real/git'),
      stat: directory,
    });
    await expect(follow('/w/.git', { stats, links: { '/w/.git': 'hop', '/w/hop': '/other' } })).resolves.toEqual({
      path: resolve('/other'),
      stat: directory,
    });
  });

  it('rejects a dangling link as an invalid repository layout', async () => {
    await expect(
      follow('/w/.git', { stats: { '/w/.git': symlink }, links: { '/w/.git': '/nowhere' } }),
    ).rejects.toThrow(
      expect.objectContaining({ code: 'repository_layout_invalid', message: expect.stringContaining('/w/.git') }),
    );
  });

  it('rejects a link loop instead of following it forever', async () => {
    const stats = { '/w/a': symlink, '/w/b': symlink };

    await expect(follow('/w/a', { stats, links: { '/w/a': 'b', '/w/b': 'a' } })).rejects.toThrow(
      expect.objectContaining({ code: 'repository_layout_invalid' }),
    );
  });
});
