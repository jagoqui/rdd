import type { LevelSetting } from '#mode/domain/mode-setting/mode-setting.model.ts';

export interface WorkspaceModeSettings {
  readonly read: (worktree: string) => Promise<LevelSetting>;
}
