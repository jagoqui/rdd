import { canonicalJson } from '#review-state/domain/review-state/canonical-json/canonical-json.ts';
import type { ReviewState } from '#review-state/domain/review-state/review-state.model.ts';

export const sameFrozenReviewer = (current: ReviewState, next: ReviewState): boolean =>
  canonicalJson(current.reviewer ?? null) === canonicalJson(next.reviewer ?? null);
