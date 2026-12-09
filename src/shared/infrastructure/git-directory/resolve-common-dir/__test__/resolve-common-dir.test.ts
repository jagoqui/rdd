import { join, resolve } from 'node:path';

import { resolveCommonDir } from '#shared/infrastructure/git-directory/resolve-common-dir/resolve-common-dir.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

const GIT_DIR = '/repo/.git/worktrees/wt';

describe('resolveCommonDir', () => {
  it('follows commondir, relative or absolute, and defaults to the git dir', async () => {
    const commondirWith = (text: string) => createRepositoryFsMock({ files: { [join(GIT_DIR, 'commondir')]: text } });

    await expect(resolveCommonDir(commondirWith('../..\n'), GIT_DIR)).resolves.toBe(resolve('/repo/.git'));
    await expect(resolveCommonDir(commondirWith('/elsewhere'), GIT_DIR)).resolves.toBe(resolve('/elsewhere'));
    await expect(resolveCommonDir(createRepositoryFsMock(), GIT_DIR)).resolves.toBe(GIT_DIR);
  });
});
