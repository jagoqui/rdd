import { changedSkipWorktreePaths } from '#snapshot/domain/candidate-tree/changed-skip-worktree-paths/changed-skip-worktree-paths.ts';

const entry = (path: string, skipWorktree: boolean) => ({ path, mode: 0o100644, oid: 'x', skipWorktree });

describe('changedSkipWorktreePaths', () => {
  it('returns only skip-worktree entries whose path changed', () => {
    const candidate = [entry('a', true), entry('b', true), entry('c', false)];

    expect(changedSkipWorktreePaths(candidate, ['a', 'c'])).toEqual(['a']);
  });
});
