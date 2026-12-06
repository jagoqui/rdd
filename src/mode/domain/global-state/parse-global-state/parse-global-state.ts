import { RDD_MODE_KEY } from '#mode/domain/global-state/global-state.constants.ts';
import { parseJsonObject } from '#mode/domain/json/parse-json-object/parse-json-object.ts';
import type { LevelSetting } from '#mode/domain/mode-setting/mode-setting.model.ts';

const settingOf = (value: unknown): LevelSetting => {
  if (value === undefined || value === null) {
    return 'unset';
  }
  const mode = typeof value === 'string' ? value.trim() : undefined;
  if (mode === '') {
    return 'unset';
  }
  return mode === 'on' || mode === 'off' ? mode : 'invalid';
};

export const parseGlobalState = (bytes: Uint8Array | undefined): LevelSetting => {
  if (bytes === undefined) {
    return 'unset';
  }
  const state = parseJsonObject(bytes);
  return state === undefined ? 'invalid' : settingOf(state[RDD_MODE_KEY]);
};
