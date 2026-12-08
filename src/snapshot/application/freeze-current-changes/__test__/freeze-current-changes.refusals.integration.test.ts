import { readFileSync } from 'node:fs';

import { expectFreezeRefused } from '#testing/fixtures/git-oracle/expect-freeze-refused.fixture.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();

afterAll(() => sandbox.cleanup());

const repositoryWithChangedSkipWorktreeEntry = (): string => {
  const dir = sandbox.initRepo(sandbox.makeTempDir());
  write(dir, 'sparse.txt', 'v1\n');
  sandbox.commitAll(dir, 'base');
  write(dir, 'sparse.txt', 'v2\n');
  sandbox.git(dir, ['add', 'sparse.txt']);
  sandbox.git(dir, ['update-index', '--skip-worktree', 'sparse.txt']);
  return dir;
};

describe('freezeCurrentChanges refuses unsupported features instead of approximating them', () => {
  it('refuses a skip-worktree entry that changes', async () => {
    await expectFreezeRefused(repositoryWithChangedSkipWorktreeEntry(), 'skip-worktree', 'sparse.txt');
  });

  it.each([
    ['filter=lfs', 'filter'],
    ['ident', 'ident'],
    ['working-tree-encoding=ISO-8859-1', 'working-tree-encoding'],
  ] as const)('refuses the %s attribute on a changed path', async (attribute, feature) => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, '.gitattributes', `*.dat ${attribute}\n`);
    write(dir, 'file.dat', 'v1\n');
    sandbox.commitAll(dir, 'base');
    write(dir, 'file.dat', 'v2 changed\n');

    await expectFreezeRefused(dir, feature, 'file.dat');
  });

  it('refuses a split index', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'a.txt', 'a\n');
    sandbox.commitAll(dir, 'base');
    sandbox.git(dir, ['update-index', '--split-index']);

    await expectFreezeRefused(dir, 'split-index');
  });

  it('leaves the real index untouched when a freeze is refused', async () => {
    const dir = repositoryWithChangedSkipWorktreeEntry();
    const before = readFileSync(sandbox.gitPath(dir, 'index'));

    await expectFreezeRefused(dir, 'skip-worktree');
    expect(readFileSync(sandbox.gitPath(dir, 'index'))).toEqual(before);
  });
});
