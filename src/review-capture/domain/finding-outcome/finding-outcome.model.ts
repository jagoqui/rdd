import type {
  FINDING_OUTCOMES,
  REFUTER_OUTCOMES,
} from '#review-capture/domain/finding-outcome/finding-outcome.constants.ts';

export type FindingOutcome = (typeof FINDING_OUTCOMES)[number];
export type RefuterOutcome = (typeof REFUTER_OUTCOMES)[number];
