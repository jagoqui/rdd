import { join } from 'node:path';

import { expectFreezeMatchesOracle } from '#testing/fixtures/git-oracle/expect-freeze-matches-oracle.fixture.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { removeWorktreePath } from '#testing/fixtures/worktree-files/remove-worktree-path.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';
import { writeWorktreeSymlink } from '#testing/fixtures/worktree-files/write-worktree-symlink.fixture.ts';

const sandbox = createGitSandbox();

afterAll(() => sandbox.cleanup());

describe('freezeCurrentChanges against the git oracle: repositories 1 to 3', () => {
  it('repo 1: basic edits, modes, symlinks, sort edges and gitlinks', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'a.txt', 'a.txt\n');
    write(dir, 'a-b/x', 'x\n');
    write(dir, 'a/b/c.txt', 'c\n');
    write(dir, 'docs/keep.md', 'keep\n');
    write(dir, 'docs/delete.md', 'delete\n');
    write(dir, 'bin/tool', '#!/bin/sh\necho hi\n');
    write(dir, 'ñandú/ünïcode.txt', 'unicode\n');
    writeWorktreeSymlink(dir, 'link', 'a.txt');
    const sub = sandbox.initRepo(join(dir, 'vendor/sub'));
    write(sub, 'lib.txt', 'v1\n');
    sandbox.commitAll(sub, 'sub v1');
    sandbox.commitAll(dir, 'base');

    write(dir, 'a/b/c.txt', 'changed\n');
    removeWorktreePath(dir, 'docs/delete.md');
    write(dir, 'bin/tool', '#!/bin/sh\necho hi\n', 0o755);
    writeWorktreeSymlink(dir, 'link', 'a-b/x');
    write(dir, 'a.txt', 'staged\n');
    sandbox.git(dir, ['add', 'a.txt']);
    write(dir, 'a.txt', 'staged then edited\n');
    write(dir, 'untracked.txt', 'never part of current-changes\n');
    write(sub, 'lib.txt', 'v2\n');
    sandbox.commitAll(sub, 'sub v2');

    const result = await expectFreezeMatchesOracle(sandbox, dir);
    expect(result.paths).toContain('vendor/sub');
  });

  it('repo 2: index v3 with intent-to-add and an unresolved merge conflict', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'conflict.txt', 'base\n');
    write(dir, 'other.txt', 'other\n');
    sandbox.commitAll(dir, 'base');
    sandbox.git(dir, ['switch', '-q', '-c', 'side']);
    write(dir, 'conflict.txt', 'side\n');
    sandbox.commitAll(dir, 'side');
    sandbox.git(dir, ['switch', '-q', 'main']);
    write(dir, 'conflict.txt', 'main\n');
    sandbox.commitAll(dir, 'main');
    expect(() => sandbox.git(dir, ['merge', '-q', 'side'])).toThrow();
    write(dir, 'conflict.txt', 'resolved in worktree\n');
    write(dir, 'intent.txt', 'declared with add -N\n');
    sandbox.git(dir, ['add', '-N', 'intent.txt']);
    write(dir, 'other.txt', 'other changed\n');

    const result = await expectFreezeMatchesOracle(sandbox, dir);
    expect(result.paths).toContain('intent.txt');
    expect(result.paths).toContain('conflict.txt');
  });

  it('repo 3: index v4 with prefix-compressed paths and optional extensions', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir(), { 'core.untrackedCache': 'true' });
    const fileAt = (i: number): string => `packages/pkg-${i % 7}/src/deep/nested/file-${String(i).padStart(3, '0')}.ts`;
    for (let i = 0; i < 300; i += 1) {
      write(dir, fileAt(i), `export const n = ${i};\n`);
    }
    sandbox.commitAll(dir, 'base');
    sandbox.git(dir, ['update-index', '--index-version', '4']);
    for (let i = 0; i < 300; i += 37) {
      write(dir, fileAt(i), `export const n = ${i * 2};\n`);
    }
    removeWorktreePath(dir, 'packages/pkg-3/src/deep/nested/file-003.ts');
    write(dir, 'scratch.txt', 'untracked\n');
    sandbox.git(dir, ['status', '--porcelain']);

    await expectFreezeMatchesOracle(sandbox, dir);
  });
});
