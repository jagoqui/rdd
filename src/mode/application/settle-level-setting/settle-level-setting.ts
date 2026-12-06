import type { LevelSetting } from '#mode/domain/mode-setting/mode-setting.model.ts';

export const settleLevelSetting = async (reading: Promise<LevelSetting>): Promise<LevelSetting> => {
  try {
    return await reading;
  } catch {
    return 'invalid';
  }
};
