import { computeRevision } from '#review-state/domain/review-state/compute-revision/compute-revision.ts';
import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { parseReviewState } from '#review-state/domain/review-state/parse-review-state/parse-review-state.ts';
import { MAX_RECORD_BYTES, REVIEW_RECORD_SCHEMA } from '#review-state/domain/review-state/review-state.constants.ts';
import type { ReviewRecord } from '#review-state/domain/review-state/review-state.model.ts';

const parseJson = (bytes: Uint8Array): unknown => {
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return undefined;
  }
};

export const decodeRecord = (bytes: Uint8Array): ReviewRecord | undefined => {
  if (bytes.byteLength > MAX_RECORD_BYTES) {
    return undefined;
  }
  const raw = parseJson(bytes);
  if (!isRecord(raw)) {
    return undefined;
  }
  const { schema, revision: storedRevision, state: rawState } = raw;
  const state = schema === REVIEW_RECORD_SCHEMA ? parseReviewState(rawState) : undefined;
  if (state === undefined) {
    return undefined;
  }
  const revision = computeRevision(state);
  return storedRevision === revision ? { schema: REVIEW_RECORD_SCHEMA, revision, state } : undefined;
};
