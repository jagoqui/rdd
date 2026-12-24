import { mkdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';

import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();
const ports = createRepositoryPorts({ fs: createNodeRepositoryFs() });

afterAll(() => sandbox.cleanup());

const newRepo = () => {
  const dir = sandbox.initRepo(sandbox.makeTempDir());
  write(dir, 'a.txt', 'a1\n');
  sandbox.commitAll(dir, 'base');
  write(dir, 'a.txt', 'a2\n');
  write(dir, 'new.txt', 'new\n');
  write(dir, 'dir/deep.txt', 'deep\n');
  return dir;
};

// `git add -u` plus `git add -- <paths>` and `git write-tree` is the reference for a candidate that includes them.
const oracleTree = (worktree: string, paths: ReadonlyArray<string>): string => {
  sandbox.git(worktree, ['add', '-u']);
  if (paths.length > 0) {
    sandbox.git(worktree, ['add', '--', ...paths]);
  }
  return sandbox.git(worktree, ['write-tree']).trim();
};

describe('freezeCurrentChanges with intended untracked files', () => {
  it('adds the selected files like git add does and leaves the others out', async () => {
    const dir = newRepo();

    const result = await freezeCurrentChanges(ports, { worktree: dir, intendedUntracked: ['dir/deep.txt', 'new.txt'] });

    expect(result.paths).toEqual(['a.txt', 'dir/deep.txt', 'new.txt']);
    expect(result.candidateTree).toBe(oracleTree(dir, ['dir/deep.txt', 'new.txt']));
  });

  it('hashes a symlink as a link and not as the file it points to', async () => {
    const dir = newRepo();
    symlinkSync('a.txt', join(dir, 'link'));

    const result = await freezeCurrentChanges(ports, { worktree: dir, intendedUntracked: ['link'] });

    expect(result.candidateTree).toBe(oracleTree(dir, ['link']));
  });

  it('keeps the bytes of a freeze that selects nothing', async () => {
    const dir = newRepo();

    const plain = await freezeCurrentChanges(ports, { worktree: dir });
    const empty = await freezeCurrentChanges(ports, { worktree: dir, intendedUntracked: [] });

    // The second freeze finds the objects already written, so only the stats may differ.
    expect({ ...empty, stats: undefined }).toEqual({ ...plain, stats: undefined });
    expect(plain.paths).toEqual(['a.txt']);
  });

  it('skips a selected path that vanished, is a directory or holds a special file', async () => {
    const dir = newRepo();
    mkdirSync(join(dir, 'empty-dir'));

    const result = await freezeCurrentChanges(ports, {
      worktree: dir,
      intendedUntracked: ['gone.txt', 'dir', 'empty-dir', 'missing/child.txt'],
    });

    expect(result.paths).toEqual(['a.txt']);
  });

  it('never reads the worktree for the staged projection', async () => {
    const dir = newRepo();

    const staged = await freezeCurrentChanges(ports, { worktree: dir, projection: 'staged' });
    const withSelection = await freezeCurrentChanges(ports, {
      worktree: dir,
      projection: 'staged',
      intendedUntracked: ['new.txt'],
    });

    expect({ ...withSelection, stats: undefined }).toEqual({ ...staged, stats: undefined });
  });
});
