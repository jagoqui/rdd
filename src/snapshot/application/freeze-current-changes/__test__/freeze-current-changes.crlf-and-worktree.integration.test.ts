import { join } from 'node:path';

import { expectFreezeMatchesOracle } from '#testing/fixtures/git-oracle/expect-freeze-matches-oracle.fixture.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();

afterAll(() => sandbox.cleanup());

describe('freezeCurrentChanges against the git oracle: repositories 4 and 5', () => {
  it('repo 4: CRLF with core.autocrlf and text, eol, -text and binary attributes', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir(), { 'core.autocrlf': 'true' });
    const attributes = ['*.txt text', '*.bat eol=crlf', '*.png binary', 'raw.dat -text', 'auto/*.md text=auto', ''];
    write(dir, '.gitattributes', attributes.join('\n'));
    write(dir, 'notes.txt', 'one\ntwo\n');
    write(dir, 'run.bat', 'echo one\n');
    write(dir, 'image.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    write(dir, 'raw.dat', 'raw\n');
    write(dir, 'auto/readme.md', 'auto\n');
    write(dir, 'plain.cfg', 'plain\n');
    write(dir, 'legacy.ini', 'already\r\ncrlf\r\n');
    sandbox.git(dir, ['-c', 'core.autocrlf=false', 'add', 'legacy.ini']);
    sandbox.commitAll(dir, 'base');

    write(dir, 'notes.txt', 'one\r\ntwo\r\nthree\r\n');
    write(dir, 'run.bat', 'echo one\r\necho two\r\n');
    write(dir, 'image.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x0d, 0x0a]));
    write(dir, 'raw.dat', 'raw\r\nstays\r\n');
    write(dir, 'auto/readme.md', 'auto\r\nchanged\r\n');
    write(dir, 'plain.cfg', 'plain\r\nchanged\r\n');
    write(dir, 'legacy.ini', 'already\r\ncrlf\r\nkept\r\n');
    write(dir, 'lonecr.cfg', 'lone\rcr\r\n');
    sandbox.git(dir, ['add', '-N', 'lonecr.cfg']);

    await expectFreezeMatchesOracle(sandbox, dir);
  });

  it('repo 5: linked worktree with its own index and HEAD', async () => {
    const main = sandbox.initRepo(sandbox.makeTempDir());
    write(main, 'shared.txt', 'shared\n');
    write(main, 'feature.txt', 'feature v0\n');
    sandbox.commitAll(main, 'base');
    const worktree = join(sandbox.makeTempDir(), 'wt');
    sandbox.git(main, ['worktree', 'add', '-q', '-b', 'feature', worktree]);
    write(worktree, 'feature.txt', 'feature v1\n');
    sandbox.commitAll(worktree, 'feature commit');
    write(worktree, 'feature.txt', 'feature v2 uncommitted\n');
    write(worktree, 'shared.txt', 'edited only in the worktree\n');
    write(main, 'shared.txt', 'edited only in main\n');

    const result = await expectFreezeMatchesOracle(sandbox, worktree);
    expect(result.paths).toEqual(['feature.txt', 'shared.txt']);
  });
});
