import type { ValidatePorts } from '#review-validate/application/ports/validate-ports.port.ts';
import type { ValidateOutcome } from '#review-validate/application/validate-gate/validate-gate.model.ts';
import { parseGateName } from '#review-validate/domain/gate-name/parse-gate-name/parse-gate-name.ts';
import { toGateResultWire } from '#review-validate/domain/gate-result-wire/to-gate-result-wire/to-gate-result-wire.ts';

// Gates are informational: this never reads a review record and never answers allowed.
export const validateGate = async ({ mode }: ValidatePorts, rawGate: string | undefined): Promise<ValidateOutcome> => {
  const gate = parseGateName(rawGate);
  if (gate === undefined) {
    return { kind: 'refused', reason: 'gate_invalid' };
  }
  return { kind: 'reported', wire: toGateResultWire(gate, await mode.isEnabled()) };
};
