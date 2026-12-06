import { join } from 'node:path';

import { locateModeDirectory } from '#mode/infrastructure/locate-mode-directory/locate-mode-directory.ts';
import { findWorktree } from '#shared/infrastructure/git-directory/find-worktree/find-worktree.ts';
import { resolveCommonDir } from '#shared/infrastructure/git-directory/resolve-common-dir/resolve-common-dir.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#shared/infrastructure/git-directory/resolve-common-dir/resolve-common-dir.ts');
vi.mock('#shared/infrastructure/git-directory/find-worktree/find-worktree.ts');

describe('locateModeDirectory', () => {
  it('finds the worktree from any path inside it and places the clone override under <git-common-dir>/rdd/review-mode/rar-authority/v1/rdd-mode', async () => {
    const fs = createRepositoryFsMock();
    vi.mocked(findWorktree).mockResolvedValue({ root: '/wt', gitDir: '/repo/.git/worktrees/wt' });
    vi.mocked(resolveCommonDir).mockResolvedValue('/repo/.git');

    await expect(locateModeDirectory(fs, '/wt/src')).resolves.toBe(
      join('/repo/.git', 'rdd', 'review-mode', 'rar-authority', 'v1', 'rdd-mode'),
    );
    expect(findWorktree).toHaveBeenCalledWith(fs, '/wt/src');
    expect(resolveCommonDir).toHaveBeenCalledWith(fs, '/repo/.git/worktrees/wt');
  });

  it('answers undefined outside a git worktree', async () => {
    vi.mocked(findWorktree).mockResolvedValue(undefined);

    await expect(locateModeDirectory(createRepositoryFsMock(), '/plain')).resolves.toBeUndefined();
    expect(resolveCommonDir).not.toHaveBeenCalled();
  });
});
