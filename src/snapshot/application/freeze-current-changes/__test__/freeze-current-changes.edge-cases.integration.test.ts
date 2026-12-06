import { EMPTY_TREE } from '#snapshot/domain/git-object/git-object.constants.ts';
import { createLatencyRepositoryFs } from '#snapshot/infrastructure/latency-repository-fs/latency-repository-fs.adapter.ts';
import { createNodeRepositoryFs } from '#snapshot/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { expectFreezeMatchesOracle } from '#testing/fixtures/git-oracle/expect-freeze-matches-oracle.fixture.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { removeWorktreePath } from '#testing/fixtures/worktree-files/remove-worktree-path.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();

afterAll(() => sandbox.cleanup());

describe('freezeCurrentChanges against the git oracle: edge cases', () => {
  it('uses the empty tree as base on an unborn branch', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'first.txt', 'first\n');
    sandbox.git(dir, ['add', 'first.txt']);
    write(dir, 'first.txt', 'first edited\n');

    const result = await expectFreezeMatchesOracle(sandbox, dir);
    expect(result.baseTree).toBe(EMPTY_TREE);
  });

  it('accepts a skip-worktree entry that does not change', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'sparse.txt', 'kept\n');
    write(dir, 'edited.txt', 'v1\n');
    sandbox.commitAll(dir, 'base');
    sandbox.git(dir, ['update-index', '--skip-worktree', 'sparse.txt']);
    removeWorktreePath(dir, 'sparse.txt');
    write(dir, 'edited.txt', 'v2\n');

    await expectFreezeMatchesOracle(sandbox, dir);
  });

  it('accepts a filter attribute on an untouched path', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, '.gitattributes', '*.bin filter=lfs diff=lfs merge=lfs -text\n');
    write(dir, 'asset.bin', 'pointer\n');
    write(dir, 'code.ts', 'v1\n');
    sandbox.commitAll(dir, 'base');
    write(dir, 'code.ts', 'v2\n');

    await expectFreezeMatchesOracle(sandbox, dir);
  });

  it('yields the same identity over a simulated remote FS', async () => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    write(dir, 'src/a.ts', 'a\n');
    write(dir, 'src/b.ts', 'b\n');
    sandbox.commitAll(dir, 'base');
    write(dir, 'src/a.ts', 'a2\n');
    const latency = createLatencyRepositoryFs(createNodeRepositoryFs(), { latencyMs: 1 });

    const result = await expectFreezeMatchesOracle(sandbox, dir, latency);
    expect(latency.stats().calls).toBeGreaterThan(0);
    expect(result.paths).toHaveLength(1);
  });
});
