import { parseGitdirFile } from '#snapshot/domain/repository-layout/parse-gitdir-file/parse-gitdir-file.ts';

describe('parseGitdirFile', () => {
  it('reads the gitdir target and trims it', () => {
    expect(parseGitdirFile('gitdir:  ../.git/worktrees/wt  \n')).toBe('../.git/worktrees/wt');
  });

  it('returns undefined when there is no gitdir line', () => {
    expect(parseGitdirFile('not a gitdir file')).toBeUndefined();
  });
});
