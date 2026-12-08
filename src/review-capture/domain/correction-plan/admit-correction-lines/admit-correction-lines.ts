import type {
  AdmitCorrectionLinesInput,
  CorrectionLinesDecision,
} from '#review-capture/domain/correction-plan/correction-plan.model.ts';

export const admitCorrectionLines = ({
  proposedLines,
  remaining,
}: AdmitCorrectionLinesInput): CorrectionLinesDecision => {
  if (!Number.isInteger(proposedLines)) {
    return { kind: 'rejected', reason: 'not_integer' };
  }
  if (proposedLines <= 0) {
    return { kind: 'rejected', reason: 'not_positive' };
  }
  return proposedLines > remaining
    ? { kind: 'rejected', reason: 'over_remaining' }
    : { kind: 'admitted', lines: proposedLines };
};
