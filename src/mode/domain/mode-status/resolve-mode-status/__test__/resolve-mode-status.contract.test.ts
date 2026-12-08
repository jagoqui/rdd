import { Ajv2020 } from 'ajv/dist/2020.js';

import type { CloneSetting, LevelSetting } from '#mode/domain/mode-setting/mode-setting.model.ts';
import schema from '#mode/domain/mode-status/rdd-mode-status.schema.json' with { type: 'json' };
import { resolveModeStatus } from '#mode/domain/mode-status/resolve-mode-status/resolve-mode-status.ts';

const LEVEL_SETTINGS: ReadonlyArray<LevelSetting> = ['unset', 'on', 'off', 'invalid'];
const CLONE_SETTINGS: ReadonlyArray<CloneSetting> = ['unset', 'off', 'invalid'];
const REVISION = `sha256:${'a'.repeat(64)}`;
const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);

const everyCombination = LEVEL_SETTINGS.flatMap((global) =>
  LEVEL_SETTINGS.flatMap((workspace) => CLONE_SETTINGS.map((clone) => ({ global, workspace, clone }))),
);

describe('rdd.rdd-mode-status/v1 contract', () => {
  it.each(everyCombination)('validates the status for %o', (levels) => {
    const withoutRevision = resolveModeStatus(levels);
    const withRevision = resolveModeStatus({ ...levels, revision: REVISION });

    expect(validate(withoutRevision), JSON.stringify(validate.errors)).toBe(true);
    expect(validate(withRevision), JSON.stringify(validate.errors)).toBe(true);
  });

  it.each([
    ['an unknown field', { extra: true }],
    ['an OFF decided by the default', { effective: 'off', source: 'default' }],
    ['a clone level that claims ON', { clone: 'on' }],
    ['a deciding level without a value', { global: '', source: 'global' }],
    ['a default decision with a level value', { global: 'on', source: 'default' }],
    ['a malformed revision', { revision: 'sha1:abc' }],
  ])('rejects %s', (_, override) => {
    const status = { ...resolveModeStatus({ global: 'unset', workspace: 'unset', clone: 'unset' }), ...override };

    expect(validate(status)).toBe(false);
  });
});
