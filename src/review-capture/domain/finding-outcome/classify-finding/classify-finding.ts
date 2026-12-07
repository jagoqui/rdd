import type { FindingOutcome, RefuterOutcome } from '#review-capture/domain/finding-outcome/finding-outcome.model.ts';
import {
  CANDIDATE_CAUSAL_DISPOSITIONS,
  FOLLOW_UP_DISPOSITIONS,
  SEVERE_SEVERITIES,
} from '#review-capture/domain/review-finding/review-finding.constants.ts';
import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';

const REFUTABLE_CLASSES = ['deterministic', 'inferential'];

export const classifyFinding = (finding: ReviewFinding, refuterOutcome?: RefuterOutcome): FindingOutcome => {
  const { severity, evidenceClass, causalDisposition } = finding;
  if (!SEVERE_SEVERITIES.some((severe) => severe === severity)) {
    return 'info';
  }
  if (evidenceClass === undefined || !REFUTABLE_CLASSES.includes(evidenceClass) || causalDisposition === undefined) {
    return 'inconclusive';
  }
  if (FOLLOW_UP_DISPOSITIONS.some((disposition) => disposition === causalDisposition)) {
    return 'follow_up';
  }
  if (!CANDIDATE_CAUSAL_DISPOSITIONS.some((disposition) => disposition === causalDisposition)) {
    return 'inconclusive';
  }
  if (refuterOutcome !== undefined) {
    return refuterOutcome;
  }
  return evidenceClass === 'deterministic' ? 'corroborated' : 'needs_refutation';
};
