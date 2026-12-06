import { computeRevision } from '#review-state/domain/review-state/compute-revision/compute-revision.ts';
import { REVIEW_RECORD_SCHEMA } from '#review-state/domain/review-state/review-state.constants.ts';
import type { ReviewRecord, ReviewState } from '#review-state/domain/review-state/review-state.model.ts';

export const createRecord = (state: ReviewState): ReviewRecord => ({
  schema: REVIEW_RECORD_SCHEMA,
  revision: computeRevision(state),
  state,
});
