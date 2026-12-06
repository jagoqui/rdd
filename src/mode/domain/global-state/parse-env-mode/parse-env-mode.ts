import type { LevelSetting } from '#mode/domain/mode-setting/mode-setting.model.ts';

const ON_VALUES = new Set(['on', 'true', '1']);
const OFF_VALUES = new Set(['off', 'false', '0']);

export const parseEnvMode = (raw: string | undefined): LevelSetting => {
  const value = raw?.trim().toLowerCase() ?? '';
  if (value === '') {
    return 'unset';
  }
  if (ON_VALUES.has(value)) {
    return 'on';
  }
  return OFF_VALUES.has(value) ? 'off' : 'invalid';
};
