import { join, resolve } from 'node:path';

import { parseGitdirFile } from '#shared/domain/git-directory/parse-gitdir-file/parse-gitdir-file.ts';
import { resolveGitDir } from '#shared/infrastructure/git-directory/resolve-git-dir/resolve-git-dir.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import type { InMemoryFsContent } from '#testing/mocks/in-memory-fs-content.model.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#shared/domain/git-directory/parse-gitdir-file/parse-gitdir-file.ts');

const WORKTREE = resolve('/w');
const DOT_GIT = join(WORKTREE, '.git');
const file = createFileStat({ kind: 'file' });
const resolveIn = (content: InMemoryFsContent) => resolveGitDir(createRepositoryFsMock(content), WORKTREE);

describe('resolveGitDir', () => {
  it('resolves a .git directory, a gitdir file relative to the worktree or absolute, and nothing else', async () => {
    vi.mocked(parseGitdirFile).mockReturnValueOnce('../wt-git').mockReturnValueOnce('/abs/git');
    const gitFile = { stats: { [DOT_GIT]: file }, files: { [DOT_GIT]: 'gitdir: x' } };

    await expect(resolveIn({ stats: { [DOT_GIT]: createFileStat({ kind: 'directory' }) } })).resolves.toBe(DOT_GIT);
    await expect(resolveIn(gitFile)).resolves.toBe(resolve(WORKTREE, '../wt-git'));
    await expect(resolveIn(gitFile)).resolves.toBe(resolve('/abs/git'));
    await expect(resolveIn({})).resolves.toBeUndefined();
    await expect(resolveIn({ stats: { [DOT_GIT]: createFileStat({ kind: 'other' }) } })).resolves.toBeUndefined();
    expect(parseGitdirFile).toHaveBeenCalledWith('gitdir: x');
  });

  it('follows a symbolic link .git to the directory or the gitdir file it points at, like git does', async () => {
    vi.mocked(parseGitdirFile).mockReturnValueOnce('../wt-git');
    const symlink = createFileStat({ kind: 'symlink' });

    await expect(
      resolveIn({
        stats: { [DOT_GIT]: symlink, '/real/.git': createFileStat({ kind: 'directory' }) },
        links: { [DOT_GIT]: '/real/.git' },
      }),
    ).resolves.toBe(resolve('/real/.git'));
    await expect(
      resolveIn({
        stats: { [DOT_GIT]: symlink, '/real/gitfile': file },
        links: { [DOT_GIT]: '/real/gitfile' },
        files: { '/real/gitfile': 'gitdir: x' },
      }),
    ).resolves.toBe(resolve(WORKTREE, '../wt-git'));
    expect(parseGitdirFile).toHaveBeenCalledWith('gitdir: x');
  });

  it('rejects a dangling symbolic link .git instead of treating the directory as no repository', async () => {
    await expect(
      resolveIn({ stats: { [DOT_GIT]: createFileStat({ kind: 'symlink' }) }, links: { [DOT_GIT]: '/nowhere' } }),
    ).rejects.toThrow(expect.objectContaining({ code: 'repository_layout_invalid' }));
  });

  it('rejects a .git file that is not a gitdir file', async () => {
    vi.mocked(parseGitdirFile).mockReturnValue(undefined);

    await expect(resolveIn({ stats: { [DOT_GIT]: file } })).rejects.toThrow(
      expect.objectContaining({ code: 'repository_layout_invalid' }),
    );
    expect(parseGitdirFile).toHaveBeenCalledWith('');
  });
});
