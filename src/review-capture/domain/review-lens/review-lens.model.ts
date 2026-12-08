import type { REVIEW_LENSES } from '#review-capture/domain/review-lens/review-lens.constants.ts';

export type ReviewLens = (typeof REVIEW_LENSES)[number];
