import { chmodSync, renameSync } from 'node:fs';
import { join } from 'node:path';

import { expectFreezeMatchesOracle } from '#testing/fixtures/git-oracle/expect-freeze-matches-oracle.fixture.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();

afterAll(() => sandbox.cleanup());

describe('verifier adversarial oracle probes', () => {
  it('V1: CRLF + text=auto + autocrlf=input in a linked worktree with worktree-only attributes', async () => {
    const main = sandbox.initRepo(sandbox.makeTempDir());
    write(main, '.gitattributes', '*.txt text=auto\n*.sh eol=lf\n');
    write(main, 'a.txt', 'one\ntwo\n');
    write(main, 'legacy.txt', 'crlf\r\nalready\r\n');
    write(main, 'run.sh', 'echo hi\n');
    write(main, 'blob.bin', Buffer.from([0, 1, 13, 10, 2]));
    sandbox.git(main, ['-c', 'core.autocrlf=false', 'add', '-A']);
    sandbox.git(main, ['-c', 'core.autocrlf=false', 'commit', '-q', '-m', 'base']);
    const wt = join(sandbox.makeTempDir(), 'wt');
    sandbox.git(main, ['worktree', 'add', '-q', '-b', 'feat', wt]);
    sandbox.git(main, ['config', 'core.autocrlf', 'input']);
    write(wt, 'a.txt', 'one\r\ntwo\r\nthree\r\n');
    write(wt, 'legacy.txt', 'crlf\r\nalready\r\nmore\r\n');
    write(wt, 'run.sh', 'echo hi\r\necho bye\r\n');
    write(wt, 'blob.bin', Buffer.from([0, 1, 13, 10, 2, 13, 10]));
    write(wt, '.gitattributes', '*.txt text=auto\n*.sh eol=lf\n*.bin -text\n');
    await expectFreezeMatchesOracle(sandbox, wt);
  });

  it('V2: a staged directory rename plus an exec-bit flip and an unstaged further rename', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'old/x.sh', '#!/bin/sh\necho x\n');
    write(dir, 'old/y.txt', 'y\n');
    write(dir, 'keep/z.txt', 'z\n', 0o755);
    sandbox.commitAll(dir, 'base');
    sandbox.git(dir, ['mv', 'old', 'new']);
    chmodSync(join(dir, 'new/x.sh'), 0o755);
    chmodSync(join(dir, 'keep/z.txt'), 0o644);
    renameSync(join(dir, 'keep'), join(dir, 'kept'));
    const result = await expectFreezeMatchesOracle(sandbox, dir);
    expect(result.paths.length).toBeGreaterThan(0);
  });

  it('V3: core.filemode=false hides an exec flip, empty file truncation and a file replaced by a dir', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir(), { 'core.filemode': 'false' });
    write(dir, 'tool', 'run\n');
    write(dir, 'empty.txt', 'not yet empty\n');
    write(dir, 'thing', 'file\n');
    sandbox.commitAll(dir, 'base');
    chmodSync(join(dir, 'tool'), 0o755);
    write(dir, 'empty.txt', '');
    renameSync(join(dir, 'thing'), join(dir, 'thing.bak'));
    write(dir, 'thing/inner.txt', 'inner\n');
    await expectFreezeMatchesOracle(sandbox, dir);
  });
});
