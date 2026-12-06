import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import type { ReviewEscalation } from '#review-state/domain/review-state/review-state.model.ts';

export const parseEscalation = (value: unknown): ReviewEscalation | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { item, id, reason } = value;
  const isValid =
    typeof item === 'number' &&
    Number.isInteger(item) &&
    item >= 0 &&
    typeof id === 'string' &&
    typeof reason === 'string';
  return isValid ? { item, id, reason } : undefined;
};
