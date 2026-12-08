import { copyFileSync, existsSync, statSync, utimesSync } from 'node:fs';
import { join } from 'node:path';

import { EMPTY_TREE } from '#snapshot/domain/git-object/git-object.constants.ts';
import type { OracleResult } from '#testing/fixtures/git-oracle/git-oracle.model.ts';
import type { GitSandbox } from '#testing/fixtures/git-sandbox/git-sandbox.model.ts';

const baseTreeOf = (sandbox: GitSandbox, worktree: string): string => {
  try {
    return sandbox.git(worktree, ['rev-parse', '--verify', '-q', 'HEAD^{tree}']).trim();
  } catch {
    return EMPTY_TREE;
  }
};

const DIFF_ARGS = [
  'diff-tree',
  '--no-commit-id',
  '--name-only',
  '-r',
  '-z',
  '--no-renames',
  '--ignore-submodules=none',
];

// Mirrors the reference engine: temp index copied with the real index timestamp, `add -u -- .`,
// `write-tree`, then `diff-tree`.
export const oracleFreeze = (sandbox: GitSandbox, worktree: string): OracleResult => {
  const baseTree = baseTreeOf(sandbox, worktree);
  const realIndex = sandbox.gitPath(worktree, 'index');
  const env = { GIT_INDEX_FILE: join(sandbox.makeTempDir('rdd-test-oracle-'), 'index') };
  if (existsSync(realIndex)) {
    copyFileSync(realIndex, env.GIT_INDEX_FILE);
    const stat = statSync(realIndex);
    utimesSync(env.GIT_INDEX_FILE, stat.atime, stat.mtime);
  } else {
    sandbox.git(worktree, ['read-tree', '--empty'], { env });
  }
  if (sandbox.git(worktree, ['ls-files', '--cached', '-z'], { env }).length > 0) {
    sandbox.git(worktree, ['add', '-u', '--', '.'], { env });
  }
  const candidateTree = sandbox.git(worktree, ['write-tree'], { env }).trim();
  const diff = sandbox.git(worktree, [...DIFF_ARGS, baseTree, candidateTree]);
  const paths = diff.split('\0').filter((part) => part.length > 0);
  paths.sort((left, right) => Buffer.compare(Buffer.from(left), Buffer.from(right)));
  return { baseTree, candidateTree, paths };
};
