import { chmodSync, existsSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';

import { expectFreezeMatchesOracle } from '#testing/fixtures/git-oracle/expect-freeze-matches-oracle.fixture.ts';
import { expectFreezeRefused } from '#testing/fixtures/git-oracle/expect-freeze-refused.fixture.ts';
import { freezeWorktree } from '#testing/fixtures/git-oracle/freeze-worktree.fixture.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { removeWorktreePath } from '#testing/fixtures/worktree-files/remove-worktree-path.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';
import { writeWorktreeSymlink } from '#testing/fixtures/worktree-files/write-worktree-symlink.fixture.ts';

const sandbox = createGitSandbox();

afterAll(() => sandbox.cleanup());

describe('freezeCurrentChanges verifier probes P1 to P3 (regression)', () => {
  it('P1: subdir attributes, text=auto eol=crlf, filemode=false chmod, symlink to file, spaces and non-ASCII', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir(), { 'core.filemode': 'false' });
    write(dir, '.gitattributes', '*.txt text\n*.md text=auto eol=crlf\n');
    write(dir, 'sub dir/.gitattributes', '*.txt -text\n');
    write(dir, 'sub dir/ñ ü/file with spaces.txt', 'one\n');
    write(dir, 'root.txt', 'root\n');
    write(dir, 'doc.md', 'doc\n');
    write(dir, 'tool.sh', 'echo\n');
    writeWorktreeSymlink(dir, 'ln', 'root.txt');
    sandbox.commitAll(dir, 'base');
    write(dir, 'sub dir/ñ ü/file with spaces.txt', 'one\r\ntwo\r\n');
    write(dir, 'root.txt', 'root\r\nedit\r\n');
    write(dir, 'doc.md', 'doc\r\nedit\r\n');
    chmodSync(join(dir, 'tool.sh'), 0o755);
    rmSync(join(dir, 'ln'));
    write(dir, 'ln', 'now a regular file\n');

    await expectFreezeMatchesOracle(sandbox, dir);
  });

  it('P2: a directory replaced by a symlink drops its tracked children and is never followed', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'a/x.txt', 'original\n');
    write(dir, 'keep.txt', 'keep\n');
    sandbox.commitAll(dir, 'base');
    write(dir, 'b/x.txt', 'content reached through a symlinked directory\n');
    removeWorktreePath(dir, 'a');
    symlinkSync('b', join(dir, 'a'));

    const result = await expectFreezeMatchesOracle(sandbox, dir);
    expect(result.paths).toEqual(['a/x.txt']);
  });

  it('P3: a tracked file replaced by a nested repository becomes a gitlink', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'vendor/lib', 'was a file\n');
    sandbox.commitAll(dir, 'base');
    removeWorktreePath(dir, 'vendor/lib');
    const sub = sandbox.initRepo(join(dir, 'vendor/lib'));
    write(sub, 'f.txt', 'x\n');
    sandbox.commitAll(sub, 'sub');

    await expectFreezeMatchesOracle(sandbox, dir);
  });
});

describe('freezeCurrentChanges verifier probes P4 to P7 and namespace validation (regression)', () => {
  it('P4: deleted .gitattributes while a text file gains CRLF', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, '.gitattributes', '*.txt text\n');
    write(dir, 'notes.txt', 'one\n');
    sandbox.commitAll(dir, 'base');
    removeWorktreePath(dir, '.gitattributes');
    write(dir, 'notes.txt', 'one\r\ntwo\r\n');

    await expectFreezeMatchesOracle(sandbox, dir);
  });

  it('P5: a gitlink replaced by a regular file', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    const sub = sandbox.initRepo(join(dir, 'mod'));
    write(sub, 'f.txt', 'x\n');
    sandbox.commitAll(sub, 'sub');
    write(dir, 'top.txt', 't\n');
    sandbox.commitAll(dir, 'base');
    rmSync(join(dir, 'mod'), { recursive: true, force: true });
    write(dir, 'mod', 'now a file\n');

    await expectFreezeMatchesOracle(sandbox, dir);
  });

  it('P7: a refused freeze creates no <ns>/ directory', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, '.gitattributes', '*.dat filter=lfs\n');
    write(dir, 'file.dat', 'v1\n');
    write(dir, 'other.txt', 'v1\n');
    sandbox.commitAll(dir, 'base');
    write(dir, 'file.dat', 'v2\n');
    write(dir, 'other.txt', 'v2 new blob\n');

    await expectFreezeRefused(dir, 'filter', 'file.dat');
    expect(existsSync(join(sandbox.gitCommonDir(dir), 'rdd'))).toBe(false);
  });

  it.each(['', '..', 'a/b', '.'])('rejects the unsafe namespace %j before any read or write', async (namespace) => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'a.txt', 'a\n');
    sandbox.commitAll(dir, 'base');

    await expect(freezeWorktree(dir, undefined, namespace)).rejects.toThrow(/namespace/);
  });
});
