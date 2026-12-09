import { statSync } from 'node:fs';
import { join } from 'node:path';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import type { FreezeResult } from '#snapshot/application/freeze-current-changes/freeze-current-changes.model.ts';
import { pathsDigest } from '#snapshot/domain/identity/paths-digest/paths-digest.ts';
import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';
import { assertObjectsComplete } from '#testing/fixtures/git-oracle/assert-objects-complete.fixture.ts';
import { fingerprintGitDirs } from '#testing/fixtures/git-oracle/fingerprint-git-dirs.fixture.ts';
import { freezeWorktree } from '#testing/fixtures/git-oracle/freeze-worktree.fixture.ts';
import { oracleFreeze } from '#testing/fixtures/git-oracle/oracle-freeze.fixture.ts';
import type { GitSandbox } from '#testing/fixtures/git-sandbox/git-sandbox.model.ts';

// F0 exit criterion (PRD §16): same candidate tree as `git add -u && git write-tree` on a temp index,
// same changed paths as `git diff-tree`, and nothing written outside `<ns>/` (PRD I1).
export const expectFreezeMatchesOracle = async (
  sandbox: GitSandbox,
  worktree: string,
  fs: RepositoryFs = createNodeRepositoryFs(),
): Promise<FreezeResult> => {
  const realIndex = sandbox.gitPath(worktree, 'index');
  const gitDirs = [sandbox.gitCommonDir(worktree), join(sandbox.gitPath(worktree, 'HEAD'), '..')];
  const before = fingerprintGitDirs(gitDirs);
  const indexMtime = statSync(realIndex, { bigint: true }).mtimeNs;

  const result = await freezeWorktree(worktree, fs);

  expect(fingerprintGitDirs(gitDirs)).toEqual(before);
  expect(statSync(realIndex, { bigint: true }).mtimeNs).toBe(indexMtime);
  assertObjectsComplete(
    sandbox,
    worktree,
    join(sandbox.gitCommonDir(worktree), 'rdd', 'objects'),
    result.candidateTree,
  );
  const oracle = oracleFreeze(sandbox, worktree);
  const oracleDigest = pathsDigest(oracle.paths);
  expect(result.baseTree).toBe(oracle.baseTree);
  const objects = join(sandbox.gitCommonDir(worktree), 'rdd', 'objects');
  const tree = (id: string, env: Record<string, string> = {}) =>
    sandbox.git(worktree, ['ls-tree', '-r', id], { env }).trim();
  const context = [
    sandbox.git(worktree, ['config', '--get-regexp', '^core[.]']),
    `ours:\n${tree(result.candidateTree, { GIT_ALTERNATE_OBJECT_DIRECTORIES: objects })}`,
    `oracle:\n${tree(oracle.candidateTree)}`,
  ].join('\n');
  expect(result.candidateTree, context).toBe(oracle.candidateTree);
  expect(result.paths).toEqual(oracle.paths);
  expect(result.pathsDigest).toBe(oracleDigest);
  expect(result.identity).toBe(
    snapshotIdentity({
      kind: 'current-changes',
      baseTree: oracle.baseTree,
      candidateTree: oracle.candidateTree,
      pathsDigest: oracleDigest,
    }),
  );
  return result;
};
