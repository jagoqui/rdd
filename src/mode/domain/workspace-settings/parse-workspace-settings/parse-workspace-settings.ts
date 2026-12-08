import { isJsonObject } from '#mode/domain/json/is-json-object/is-json-object.ts';
import { parseJsonObject } from '#mode/domain/json/parse-json-object/parse-json-object.ts';
import type { LevelSetting } from '#mode/domain/mode-setting/mode-setting.model.ts';
import { ENABLED_PATH } from '#mode/domain/workspace-settings/workspace-settings.constants.ts';

const MISSING = Symbol('missing');

const lookup = (root: unknown, path: ReadonlyArray<string>): unknown => {
  let node = root;
  for (const key of path) {
    if (!isJsonObject(node)) {
      return undefined;
    }
    if (!Object.hasOwn(node, key)) {
      return MISSING;
    }
    node = node[key];
  }
  return node;
};

const settingOf = (enabled: unknown): LevelSetting => {
  if (enabled === MISSING) {
    return 'unset';
  }
  if (typeof enabled !== 'boolean') {
    return 'invalid';
  }
  return enabled ? 'on' : 'off';
};

export const parseWorkspaceSettings = (bytes: Uint8Array | undefined): LevelSetting => {
  if (bytes === undefined) {
    return 'unset';
  }
  const settings = parseJsonObject(bytes);
  return settings === undefined ? 'invalid' : settingOf(lookup(settings, ENABLED_PATH));
};
