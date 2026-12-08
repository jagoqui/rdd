import { join } from 'node:path';

import { isSafeSettingsDir } from '#mode/domain/workspace-settings/is-safe-settings-dir/is-safe-settings-dir.ts';
import { parseWorkspaceSettings } from '#mode/domain/workspace-settings/parse-workspace-settings/parse-workspace-settings.ts';
import { createLocalWorkspaceModeSettings } from '#mode/infrastructure/local-workspace-mode-settings/local-workspace-mode-settings.adapter.ts';
import { findWorktree } from '#shared/infrastructure/git-directory/find-worktree/find-worktree.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#mode/domain/workspace-settings/is-safe-settings-dir/is-safe-settings-dir.ts');
vi.mock('#mode/domain/workspace-settings/parse-workspace-settings/parse-workspace-settings.ts');
vi.mock('#shared/infrastructure/git-directory/find-worktree/find-worktree.ts');

const DEFAULT_PATH = join('/w', '.platform-agentic', 'settings.json');
const bytes = new Uint8Array([7]);

describe('createLocalWorkspaceModeSettings', () => {
  beforeEach(() => {
    vi.mocked(isSafeSettingsDir).mockReturnValue(true);
    vi.mocked(parseWorkspaceSettings).mockReturnValue('off');
    vi.mocked(findWorktree).mockResolvedValue({ root: '/w', gitDir: '/w/.git' });
  });

  it('reads <worktree>/.platform-agentic/settings.json of the worktree it is asked about', async () => {
    const fs = createRepositoryFsMock({
      files: { [DEFAULT_PATH]: bytes },
      stats: { [DEFAULT_PATH]: createFileStat() },
    });

    await expect(createLocalWorkspaceModeSettings({ fs }).read('/w')).resolves.toBe('off');
    expect(isSafeSettingsDir).toHaveBeenCalledWith('.platform-agentic');
    expect(parseWorkspaceSettings).toHaveBeenCalledWith(bytes);
  });

  it('reads the settings of the worktree root when asked about a path inside it', async () => {
    const fs = createRepositoryFsMock({
      files: { [DEFAULT_PATH]: bytes },
      stats: { [DEFAULT_PATH]: createFileStat() },
    });

    await expect(createLocalWorkspaceModeSettings({ fs }).read('/w/src/deep')).resolves.toBe('off');
    expect(findWorktree).toHaveBeenCalledWith(fs, '/w/src/deep');
    expect(fs.readFile).toHaveBeenCalledWith(DEFAULT_PATH);
  });

  it('reads relative to the given path when it is not inside any worktree', async () => {
    vi.mocked(findWorktree).mockResolvedValue(undefined);
    const path = join('/plain', '.platform-agentic', 'settings.json');
    const fs = createRepositoryFsMock({ files: { [path]: bytes }, stats: { [path]: createFileStat() } });

    await createLocalWorkspaceModeSettings({ fs }).read('/plain');

    expect(fs.readFile).toHaveBeenCalledWith(path);
  });

  it('reads a configured settings folder relative to the worktree', async () => {
    const path = join('/w', 'conf', 'settings.json');
    const fs = createRepositoryFsMock({ files: { [path]: bytes }, stats: { [path]: createFileStat() } });

    await createLocalWorkspaceModeSettings({ fs, settingsDir: 'conf' }).read('/w');

    expect(fs.readFile).toHaveBeenCalledWith(path);
  });

  it('has no value when the settings file does not exist', async () => {
    await expect(createLocalWorkspaceModeSettings({ fs: createRepositoryFsMock() }).read('/w')).resolves.toBe('unset');
    expect(parseWorkspaceSettings).not.toHaveBeenCalled();
  });

  it.each([
    ['a settings folder that escapes the worktree', false, createFileStat()],
    ['a symlink', true, createFileStat({ kind: 'symlink' })],
    ['a directory', true, createFileStat({ kind: 'directory' })],
    ['a file over 1 MiB', true, createFileStat({ size: 1024 * 1024 + 1 })],
  ])('counts %s as invalid without reading it', async (_, safe, stat) => {
    vi.mocked(isSafeSettingsDir).mockReturnValue(safe);
    const fs = createRepositoryFsMock({ stats: { [DEFAULT_PATH]: stat } });

    await expect(createLocalWorkspaceModeSettings({ fs }).read('/w')).resolves.toBe('invalid');
    expect(fs.readFile).not.toHaveBeenCalled();
  });

  it('exposes no way to write the versioned settings file', () => {
    expect(Object.keys(createLocalWorkspaceModeSettings({ fs: createRepositoryFsMock() }))).toEqual(['read']);
  });
});
