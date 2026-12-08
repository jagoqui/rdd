import type { GateName } from '#review-validate/domain/gate-name/gate-name.model.ts';
import {
  GATE_REASONS,
  GATE_RESULT_SCHEMA_ID,
} from '#review-validate/domain/gate-result-wire/gate-result-wire.constants.ts';
import type { GateResultWire } from '#review-validate/domain/gate-result-wire/gate-result-wire.model.ts';

export const toGateResultWire = (gate: GateName, enabled: boolean): GateResultWire => ({
  schema: GATE_RESULT_SCHEMA_ID,
  result: 'invalidated',
  allowed: false,
  action: 'repository-policy',
  reason: enabled ? GATE_REASONS.unmanaged : GATE_REASONS.disabledUnmanaged,
  context: { gate },
  delivery: enabled ? 'unmanaged' : 'disabled/unmanaged',
});
