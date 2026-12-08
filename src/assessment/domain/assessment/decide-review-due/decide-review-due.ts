import type { ReviewDueReason, RiskLevel } from '#assessment/domain/assessment/assessment.model.ts';

interface ReviewDueDecision {
  readonly reviewDue: boolean;
  readonly reviewDueReason: ReviewDueReason;
}

// RF-A2 order: already_reviewed, then high_risk, then under_budget (medium), then passive.
export const decideReviewDue = (consumed: boolean, risk: RiskLevel): ReviewDueDecision => {
  if (consumed) {
    return { reviewDue: false, reviewDueReason: 'already_reviewed' };
  }
  if (risk === 'high') {
    return { reviewDue: true, reviewDueReason: 'high_risk' };
  }
  return { reviewDue: false, reviewDueReason: risk === 'medium' ? 'under_budget' : 'passive' };
};
