import { canonicalJson } from '#review-state/domain/review-state/canonical-json/canonical-json.ts';
import type { ReviewState } from '#review-state/domain/review-state/review-state.model.ts';

const bindingKey = (state: ReviewState): string => {
  const {
    status: _status,
    acknowledgementToken: _token,
    invalidationReason: _invalidationReason,
    createdAt: _createdAt,
    reviewer: _reviewer,
    capture: _capture,
    resultReopens: _resultReopens,
    consentChannel: _consentChannel,
    ...binding
  } = state;
  return canonicalJson(binding);
};

export const sameBinding = (left: ReviewState, right: ReviewState): boolean => bindingKey(left) === bindingKey(right);
