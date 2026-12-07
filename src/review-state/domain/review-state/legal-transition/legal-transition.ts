import { LEGAL_TRANSITIONS } from '#review-state/domain/review-state/review-state.constants.ts';
import type { ReviewStatus } from '#review-state/domain/review-state/review-state.model.ts';

export const legalTransition = (from: ReviewStatus, to: ReviewStatus): boolean =>
  LEGAL_TRANSITIONS.some((entry) => {
    const allowed: ReadonlyArray<ReviewStatus> = entry.to;
    return entry.from === from && allowed.some((status) => status === to);
  });
