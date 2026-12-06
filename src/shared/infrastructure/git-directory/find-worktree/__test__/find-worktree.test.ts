import { resolve } from 'node:path';

import { findWorktree } from '#shared/infrastructure/git-directory/find-worktree/find-worktree.ts';
import { resolveGitDir } from '#shared/infrastructure/git-directory/resolve-git-dir/resolve-git-dir.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#shared/infrastructure/git-directory/resolve-git-dir/resolve-git-dir.ts');

const fs = createRepositoryFsMock();
const REPO = resolve('/repo');

describe('findWorktree', () => {
  it('answers the path itself when it is the worktree root', async () => {
    vi.mocked(resolveGitDir).mockResolvedValueOnce('/repo/.git');

    await expect(findWorktree(fs, '/repo/')).resolves.toEqual({ root: REPO, gitDir: '/repo/.git' });
    expect(resolveGitDir).toHaveBeenCalledWith(fs, REPO);
  });

  it('walks up from a nested directory to the nearest directory that holds .git', async () => {
    vi.mocked(resolveGitDir).mockImplementation(async (_fs, directory) =>
      directory === REPO ? '/main/.git/worktrees/repo' : undefined,
    );

    await expect(findWorktree(fs, '/repo/src/deep')).resolves.toEqual({
      root: REPO,
      gitDir: '/main/.git/worktrees/repo',
    });
    expect(vi.mocked(resolveGitDir).mock.calls.map(([, directory]) => directory)).toEqual([
      resolve('/repo/src/deep'),
      resolve('/repo/src'),
      REPO,
    ]);
  });

  it('answers undefined when no ancestor is a worktree', async () => {
    vi.mocked(resolveGitDir).mockResolvedValue(undefined);

    await expect(findWorktree(fs, '/plain/dir')).resolves.toBeUndefined();
    expect(vi.mocked(resolveGitDir).mock.calls.at(-1)?.[1]).toBe(resolve('/'));
  });

  it('propagates an invalid .git file instead of skipping the directory that holds it', async () => {
    vi.mocked(resolveGitDir).mockRejectedValue(new Error('invalid gitdir file'));

    await expect(findWorktree(fs, '/repo/src')).rejects.toThrow('invalid gitdir file');
  });
});
