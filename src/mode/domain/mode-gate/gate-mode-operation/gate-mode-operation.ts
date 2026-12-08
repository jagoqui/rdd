import { WORKSPACE_ENABLED_KEY } from '#mode/domain/mode-gate/mode-gate.constants.ts';
import type { ModeContinuation, ModeGate, ModeOperation } from '#mode/domain/mode-gate/mode-gate.model.ts';
import type { ModeLevel, RddModeStatus } from '#mode/domain/mode-status/mode-status.model.ts';

const continuationFor = (source: ModeLevel): ModeContinuation =>
  source === 'workspace'
    ? { kind: 'setting', key: WORKSPACE_ENABLED_KEY, value: true }
    : { kind: 'command', command: ['mode', 'enable', '--scope', source] };

export const gateModeOperation = (status: RddModeStatus, operation: ModeOperation): ModeGate => {
  if (operation !== 'mutate' || status.effective === 'on') {
    return { allowed: true, status };
  }
  return {
    allowed: false,
    reason: 'rdd_disabled',
    source: status.source,
    continuation: continuationFor(status.source),
    status,
  };
};
