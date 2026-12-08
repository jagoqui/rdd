import { isRegularNonExecutableGitMode } from '#assessment/domain/passive-content/is-regular-non-executable-git-mode/is-regular-non-executable-git-mode.ts';

describe('isRegularNonExecutableGitMode', () => {
  it.each([
    ['a missing side', undefined],
    ['a regular file', 0o100644],
  ])('accepts %s', (_, mode) => {
    expect(isRegularNonExecutableGitMode(mode)).toBe(true);
  });

  it.each([
    ['an executable file', 0o100755],
    ['a symbolic link', 0o120000],
    ['a gitlink', 0o160000],
    ['a tree', 0o040000],
    ['a zero mode', 0],
  ])('refuses %s', (_, mode) => {
    expect(isRegularNonExecutableGitMode(mode)).toBe(false);
  });
});
