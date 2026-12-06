import type { GitSandbox } from '#testing/fixtures/git-sandbox/git-sandbox.model.ts';

const LS_TREE_LINE = /^\d+ (\w+) ([0-9a-f]+)\t/;

export const assertObjectsComplete = (sandbox: GitSandbox, worktree: string, alternate: string, tree: string): void => {
  const env = { GIT_ALTERNATE_OBJECT_DIRECTORIES: alternate };
  const oids = sandbox
    .git(worktree, ['ls-tree', '-r', '-t', '-z', tree], { env })
    .split('\0')
    .flatMap((line) => {
      const [, type, oid] = LS_TREE_LINE.exec(line) ?? [];
      return type === undefined || oid === undefined || type === 'commit' ? [] : [oid];
    });
  if (oids.length === 0) {
    return;
  }
  const check = sandbox.git(worktree, ['cat-file', '--batch-check'], { env, input: `${oids.join('\n')}\n` });
  const missing = check.split('\n').filter((line) => line.endsWith(' missing'));
  if (missing.length > 0) {
    throw new Error(`objects missing from repository + private store: ${missing.join(', ')}`);
  }
};
