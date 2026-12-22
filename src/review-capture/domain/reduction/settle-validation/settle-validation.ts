import type { RecordCapture } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { MAX_VALIDATOR_ATTEMPTS } from '#review-capture/domain/reduction/settle-validation/settle-validation.constants.ts';
import type {
  SettleValidationInput,
  ValidationSettlement,
} from '#review-capture/domain/reduction/settle-validation/settle-validation.model.ts';
import { matchKind } from '#shared/domain/match-kind/match-kind.ts';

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
  return matchKind(outcome, {
    inconclusive: ({ attemptDigest }): ValidationSettlement => settleAttempt(capture, attemptDigest),
    over_budget: ({ correction }) => ({
      kind: 'update',
      update: { status: 'escalated', capture: { ...capture, correction } },
    }),
    verdict: ({ role, correction, outcome: verdict }) => {
      const settled = { ...capture, admittedRoles: [...capture.admittedRoles, role], correction };
      return {
        kind: 'update',
        update:
          verdict === 'passed'
            ? { status: 'approved', capture: settled, acknowledgementToken }
            : { status: 'escalated', capture: settled },
      };
    },
  });
};
