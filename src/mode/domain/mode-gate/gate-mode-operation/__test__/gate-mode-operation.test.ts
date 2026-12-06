import { gateModeOperation } from '#mode/domain/mode-gate/gate-mode-operation/gate-mode-operation.ts';
import type { RddModeStatus } from '#mode/domain/mode-status/mode-status.model.ts';

const base = { schema: 'rdd.rdd-mode-status/v1', global: '', workspace: '', clone: '' } as const;
const enabled: RddModeStatus = { ...base, effective: 'on', source: 'default' };
const disabledBy = (source: 'global' | 'workspace' | 'clone'): RddModeStatus => ({
  ...base,
  [source]: 'off',
  effective: 'off',
  source,
});

describe('gateModeOperation', () => {
  it('allows every operation while RDD is on', () => {
    for (const operation of ['read', 'mutate', 'abandon'] as const) {
      expect(gateModeOperation(enabled, operation)).toEqual({ allowed: true, status: enabled });
    }
  });

  it('keeps reads and the separately sanctioned abandon available while RDD is off', () => {
    const status = disabledBy('global');

    expect(gateModeOperation(status, 'read')).toEqual({ allowed: true, status });
    expect(gateModeOperation(status, 'abandon')).toEqual({ allowed: true, status });
  });

  it.each([
    ['global', { kind: 'command', command: ['mode', 'enable', '--scope', 'global'] }],
    ['clone', { kind: 'command', command: ['mode', 'enable', '--scope', 'clone'] }],
    ['workspace', { kind: 'setting', key: 'capabilities.rdd.enabled', value: true }],
  ] as const)('refuses a mutation with rdd_disabled and the %s continuation', (source, continuation) => {
    const status = disabledBy(source);

    expect(gateModeOperation(status, 'mutate')).toEqual({
      allowed: false,
      reason: 'rdd_disabled',
      source,
      continuation,
      status,
    });
  });
});
