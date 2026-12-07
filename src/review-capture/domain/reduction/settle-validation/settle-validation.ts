import type { RecordCapture } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { MAX_VALIDATOR_ATTEMPTS } from '#review-capture/domain/reduction/settle-validation/settle-validation.constants.ts';
import type {
  SettleValidationInput,
  ValidationSettlement,
} from '#review-capture/domain/reduction/settle-validation/settle-validation.model.ts';

const settleAttempt = (capture: RecordCapture, attemptDigest: string): ValidationSettlement => {
  if (capture.validatorAttempts.includes(attemptDigest)) {
    return { kind: 'unchanged' };
  }
  if (capture.validatorAttempts.length >= MAX_VALIDATOR_ATTEMPTS) {
    return { kind: 'exhausted' };
  }
  return {
    kind: 'update',
    update: {
      status: 'correction_required',
      capture: { ...capture, validatorAttempts: [...capture.validatorAttempts, attemptDigest] },
    },
  };
};

export const settleValidation = ({
  capture,
  outcome,
  acknowledgementToken,
}: SettleValidationInput): ValidationSettlement => {
  switch (outcome.kind) {
    case 'inconclusive':
      return settleAttempt(capture, outcome.attemptDigest);
    case 'over_budget':
      return {
        kind: 'update',
        update: { status: 'escalated', capture: { ...capture, correction: outcome.correction } },
      };
    case 'verdict': {
      const settled = {
        ...capture,
        admittedRoles: [...capture.admittedRoles, outcome.role],
        correction: outcome.correction,
      };
      return {
        kind: 'update',
        update:
          outcome.outcome === 'passed'
            ? { status: 'approved', capture: settled, acknowledgementToken }
            : { status: 'escalated', capture: settled },
      };
    }
  }
};
