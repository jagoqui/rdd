import type { LevelSetting, ModeValue } from '#mode/domain/mode-setting/mode-setting.model.ts';

export interface GlobalModeSettings {
  readonly read: () => Promise<LevelSetting>;
  readonly isSetByEnvironment: () => boolean;
  readonly write: (mode: ModeValue, recordedAt: Date) => Promise<void>;
}
