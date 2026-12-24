import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { freezeFixDiff } from '#snapshot/application/freeze-fix-diff/freeze-fix-diff.use-case.ts';
import { FIX_DIFF_KIND } from '#snapshot/domain/identity/identity.constants.ts';
import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();
const ports = createRepositoryPorts({ fs: createNodeRepositoryFs() });

afterAll(() => sandbox.cleanup());

const stagedRepository = async () => {
  const dir = sandbox.initRepo(sandbox.makeTempDir());
  write(dir, 'a.txt', 'a\n');
  sandbox.commitAll(dir, 'base');
  write(dir, 'a.txt', 'a staged\n');
  sandbox.git(dir, ['add', 'a.txt']);
  const candidate = await freezeCurrentChanges(ports, { worktree: dir, projection: 'staged' });
  return { dir, candidate };
};

describe('freezeFixDiff for the staged projection', () => {
  it('freezes the index, not the worktree, and mints a staged fix-diff identity', async () => {
    const { dir, candidate } = await stagedRepository();
    write(dir, 'a.txt', 'a edited after staging, never added\n');
    write(dir, 'b.txt', 'b staged as the correction\n');
    sandbox.git(dir, ['add', 'b.txt']);

    const fix = await freezeFixDiff(ports, { worktree: dir, baseTree: candidate.candidateTree, projection: 'staged' });

    expect(fix).toMatchObject({ kind: 'fix-diff', projection: 'staged', paths: ['b.txt'] });
    expect(fix.candidateTree).toBe(
      (await freezeCurrentChanges(ports, { worktree: dir, projection: 'staged' })).candidateTree,
    );
    expect(fix.identity).toBe(
      snapshotIdentity({
        kind: FIX_DIFF_KIND,
        projection: 'staged',
        baseTree: fix.baseTree,
        candidateTree: fix.candidateTree,
        pathsDigest: fix.pathsDigest,
      }),
    );
  });

  it('keeps the workspace fix-diff identity and shape unchanged', async () => {
    const { dir, candidate } = await stagedRepository();

    const fix = await freezeFixDiff(ports, { worktree: dir, baseTree: candidate.candidateTree });

    expect(fix).not.toHaveProperty('projection');
    expect(fix.identity).toBe(
      snapshotIdentity({
        kind: FIX_DIFF_KIND,
        baseTree: fix.baseTree,
        candidateTree: fix.candidateTree,
        pathsDigest: fix.pathsDigest,
      }),
    );
  });
});
