import type { ModeLevels } from '#mode/domain/mode-status/mode-status.model.ts';
import { resolveModeStatus } from '#mode/domain/mode-status/resolve-mode-status/resolve-mode-status.ts';

const levels = (overrides: Partial<ModeLevels>): ModeLevels => ({
  global: 'unset',
  workspace: 'unset',
  clone: 'unset',
  ...overrides,
});

describe('resolveModeStatus', () => {
  it.each<[string, Partial<ModeLevels>, 'on' | 'off', string]>([
    ['nobody chose', {}, 'on', 'default'],
    ['global on, workspace unset', { global: 'on' }, 'on', 'global'],
    ['global on, workspace on', { global: 'on', workspace: 'on' }, 'on', 'workspace'],
    ['global off wins over everything', { global: 'off', workspace: 'on', clone: 'off' }, 'off', 'global'],
    ['workspace off wins over global on', { global: 'on', workspace: 'off' }, 'off', 'workspace'],
    ['clone off wins over a workspace off', { workspace: 'off', clone: 'off' }, 'off', 'clone'],
    [
      'global off wins over clone off and workspace off',
      { global: 'off', workspace: 'off', clone: 'off' },
      'off',
      'global',
    ],
    [
      'workspace off decides when the clone says nothing',
      { global: 'on', workspace: 'off', clone: 'unset' },
      'off',
      'workspace',
    ],
    ['an invalid clone wins over an invalid workspace', { workspace: 'invalid', clone: 'invalid' }, 'off', 'clone'],
    ['clone off wins over global and workspace on', { global: 'on', workspace: 'on', clone: 'off' }, 'off', 'clone'],
    ['workspace on decides without global', { workspace: 'on' }, 'on', 'workspace'],
  ])('follows the PRD table when %s', (_, overrides, effective, source) => {
    expect(resolveModeStatus(levels(overrides))).toMatchObject({ effective, source });
  });

  it('counts an invalid or unreadable level as OFF and reports it as off', () => {
    expect(resolveModeStatus(levels({ global: 'invalid' }))).toMatchObject({ global: 'off', source: 'global' });
    expect(resolveModeStatus(levels({ workspace: 'invalid' }))).toMatchObject({
      workspace: 'off',
      effective: 'off',
      source: 'workspace',
    });
    expect(resolveModeStatus(levels({ clone: 'invalid' }))).toMatchObject({
      clone: 'off',
      effective: 'off',
      source: 'clone',
    });
  });

  it('projects every level with the contract field order and an empty string for no value', () => {
    const status = resolveModeStatus(levels({ global: 'on', clone: 'off', revision: 'sha256:r' }));

    expect(Object.keys(status)).toEqual(['schema', 'global', 'workspace', 'clone', 'effective', 'source', 'revision']);
    expect(status).toEqual({
      schema: 'rdd.rdd-mode-status/v1',
      global: 'on',
      workspace: '',
      clone: 'off',
      effective: 'off',
      source: 'clone',
      revision: 'sha256:r',
    });
  });

  it('omits the revision when the clone has no override record', () => {
    expect(resolveModeStatus(levels({}))).not.toHaveProperty('revision');
  });
});
