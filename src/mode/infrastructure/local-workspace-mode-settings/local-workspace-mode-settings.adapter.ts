import { join } from 'node:path';

import type { WorkspaceModeSettings } from '#mode/application/ports/workspace-mode-settings.port.ts';
import type { LevelSetting } from '#mode/domain/mode-setting/mode-setting.model.ts';
import { isSafeSettingsDir } from '#mode/domain/workspace-settings/is-safe-settings-dir/is-safe-settings-dir.ts';
import { parseWorkspaceSettings } from '#mode/domain/workspace-settings/parse-workspace-settings/parse-workspace-settings.ts';
import {
  DEFAULT_SETTINGS_DIR,
  SETTINGS_FILE_NAME,
} from '#mode/domain/workspace-settings/workspace-settings.constants.ts';
import { MAX_SETTINGS_BYTES } from '#mode/infrastructure/local-workspace-mode-settings/local-workspace-mode-settings.constants.ts';
import type { LocalWorkspaceModeSettingsOptions } from '#mode/infrastructure/local-workspace-mode-settings/local-workspace-mode-settings.model.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { findWorktree } from '#shared/infrastructure/git-directory/find-worktree/find-worktree.ts';

const readSettingsFile = async (fs: RepositoryFs, path: string): Promise<LevelSetting> => {
  const stat = await fs.lstat(path);
  if (stat === undefined) {
    return 'unset';
  }
  if (stat.kind !== 'file' || stat.size > MAX_SETTINGS_BYTES) {
    return 'invalid';
  }
  return parseWorkspaceSettings(await fs.readFile(path));
};

export const createLocalWorkspaceModeSettings = ({
  fs,
  settingsDir = DEFAULT_SETTINGS_DIR,
}: LocalWorkspaceModeSettingsOptions): WorkspaceModeSettings => ({
  read: async (path) => {
    if (!isSafeSettingsDir(settingsDir)) {
      return 'invalid';
    }
    const root = (await findWorktree(fs, path))?.root ?? path;
    return readSettingsFile(fs, join(root, settingsDir, SETTINGS_FILE_NAME));
  },
});
