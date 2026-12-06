import { isSafeSettingsDir } from '#mode/domain/workspace-settings/is-safe-settings-dir/is-safe-settings-dir.ts';

describe('isSafeSettingsDir', () => {
  it.each(['.platform-agentic', 'config/rdd', 'a..b', '.x'])('accepts the worktree-relative folder %s', (dir) => {
    expect(isSafeSettingsDir(dir)).toBe(true);
  });

  it.each([
    ['an empty folder', ''],
    ['an absolute POSIX path', '/etc'],
    ['an absolute Windows path', 'C:\\settings'],
    ['a UNC path', '\\\\server\\share'],
    ['a parent segment', '../outside'],
    ['a nested parent segment', 'a/../../b'],
    ['a Windows parent segment', 'a\\..\\b'],
    ['a NUL byte', 'a\0b'],
  ])('rejects %s', (_, dir) => {
    expect(isSafeSettingsDir(dir)).toBe(false);
  });
});
