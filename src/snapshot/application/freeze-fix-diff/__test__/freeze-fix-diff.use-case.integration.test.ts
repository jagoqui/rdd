import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { freezeFixDiff } from '#snapshot/application/freeze-fix-diff/freeze-fix-diff.use-case.ts';
import { BASE_DIFF_KIND, CURRENT_CHANGES_KIND, FIX_DIFF_KIND } from '#snapshot/domain/identity/identity.constants.ts';
import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';
import { assertObjectsComplete } from '#testing/fixtures/git-oracle/assert-objects-complete.fixture.ts';
import { fingerprintGitDirs } from '#testing/fixtures/git-oracle/fingerprint-git-dirs.fixture.ts';
import { freezeWorktree } from '#testing/fixtures/git-oracle/freeze-worktree.fixture.ts';
import { oracleFreeze } from '#testing/fixtures/git-oracle/oracle-freeze.fixture.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { removeWorktreePath } from '#testing/fixtures/worktree-files/remove-worktree-path.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();

afterAll(() => sandbox.cleanup());

const createCandidateRepository = async () => {
  const dir = sandbox.initRepo(sandbox.makeTempDir());
  write(dir, 'a.txt', 'a\n');
  write(dir, 'src/b.txt', 'b\n');
  write(dir, 'src/deep/c.txt', 'c\n');
  write(dir, 'keep.txt', 'keep\n');
  sandbox.commitAll(dir, 'base');
  write(dir, 'a.txt', 'a edited by the author\n');
  write(dir, 'src/b.txt', 'b edited by the author\n');
  const candidate = await freezeWorktree(dir);
  expect(oracleFreeze(sandbox, dir).candidateTree).toBe(candidate.candidateTree);
  return { dir, candidate };
};

const freezeFix = (dir: string, baseTree: string) =>
  freezeFixDiff(createRepositoryPorts({ fs: createNodeRepositoryFs() }), { worktree: dir, baseTree });

const readStatus = (dir: string): string =>
  sandbox.git(dir, ['status', '--porcelain'], { env: { GIT_OPTIONAL_LOCKS: '0' } });

const changedBetween = (dir: string, base: string, candidate: string): Array<string> =>
  sandbox
    .git(dir, ['diff-tree', '--no-commit-id', '--name-only', '-r', '--no-renames', '-z', base, candidate])
    .split('\0')
    .filter((path) => path.length > 0);

describe('freezeFixDiff against real git', () => {
  it('bases the fix-diff on the previous candidate tree and its tree diff is exactly the correction edit', async () => {
    const { dir, candidate } = await createCandidateRepository();
    write(dir, 'src/b.txt', 'b corrected after the review\n');

    const fix = await freezeFix(dir, candidate.candidateTree);
    const oracle = oracleFreeze(sandbox, dir);

    expect(fix.kind).toBe('fix-diff');
    expect(fix.baseTree).toBe(candidate.candidateTree);
    expect(fix.baseTree).not.toBe(candidate.baseTree);
    expect(fix.candidateTree).toBe(oracle.candidateTree);
    expect(fix.paths).toEqual(['src/b.txt']);
    expect(changedBetween(dir, fix.baseTree, fix.candidateTree)).toEqual(fix.paths);
    expect(sandbox.git(dir, ['show', `${fix.candidateTree}:src/b.txt`])).toBe('b corrected after the review\n');
    expect(sandbox.git(dir, ['show', `${fix.baseTree}:src/b.txt`])).toBe('b edited by the author\n');
    assertObjectsComplete(sandbox, dir, join(sandbox.gitCommonDir(dir), 'rdd', 'objects'), fix.candidateTree);
  });

  it('reports the correction against the candidate even when it touches several files, deletes one and nests deeper', async () => {
    const { dir, candidate } = await createCandidateRepository();
    write(dir, 'a.txt', 'a corrected\n');
    write(dir, 'src/deep/c.txt', 'c corrected\n');
    removeWorktreePath(dir, 'keep.txt');

    const fix = await freezeFix(dir, candidate.candidateTree);
    oracleFreeze(sandbox, dir);

    expect(fix.paths).toEqual(['a.txt', 'keep.txt', 'src/deep/c.txt']);
    expect(changedBetween(dir, fix.baseTree, fix.candidateTree)).toEqual(fix.paths);
  });

  it('reports an empty delta when the worktree still equals the previous candidate', async () => {
    const { dir, candidate } = await createCandidateRepository();

    const fix = await freezeFix(dir, candidate.candidateTree);

    expect(fix.candidateTree).toBe(candidate.candidateTree);
    expect(fix.paths).toEqual([]);
  });

  it('leaves the real index, the git directory and the worktree untouched', async () => {
    const { dir, candidate } = await createCandidateRepository();
    write(dir, 'src/b.txt', 'b corrected after the review\n');
    const gitDirs = [sandbox.gitCommonDir(dir)];
    const realIndex = sandbox.gitPath(dir, 'index');
    const before = fingerprintGitDirs(gitDirs);
    const indexMtime = statSync(realIndex, { bigint: true }).mtimeNs;
    const worktreeBefore = readFileSync(join(dir, 'src/b.txt'), 'utf8');
    const statusBefore = readStatus(dir);

    await freezeFix(dir, candidate.candidateTree);

    expect(fingerprintGitDirs(gitDirs)).toEqual(before);
    expect(statSync(realIndex, { bigint: true }).mtimeNs).toBe(indexMtime);
    expect(readFileSync(join(dir, 'src/b.txt'), 'utf8')).toBe(worktreeBefore);
    expect(readStatus(dir)).toBe(statusBefore);
  });

  it('gives a fix-diff identity that differs from the current-changes and base-diff identities of equal trees', async () => {
    const { dir, candidate } = await createCandidateRepository();
    write(dir, 'src/b.txt', 'b corrected after the review\n');

    const fix = await freezeFix(dir, candidate.candidateTree);
    const equalComponents = {
      baseTree: fix.baseTree,
      candidateTree: fix.candidateTree,
      pathsDigest: fix.pathsDigest,
    };

    expect(fix.identity).toBe(snapshotIdentity({ kind: FIX_DIFF_KIND, ...equalComponents }));
    expect(fix.identity).not.toBe(snapshotIdentity({ kind: CURRENT_CHANGES_KIND, ...equalComponents }));
    expect(fix.identity).not.toBe(snapshotIdentity({ kind: BASE_DIFF_KIND, ...equalComponents }));
  });
});
