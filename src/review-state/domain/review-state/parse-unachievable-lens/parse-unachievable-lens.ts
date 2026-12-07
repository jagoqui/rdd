import { isCount } from '#review-state/domain/review-state/is-count/is-count.ts';
import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { oneOf } from '#review-state/domain/review-state/one-of/one-of.ts';
import { REVIEW_LENSES } from '#review-state/domain/review-state/review-state.constants.ts';
import type { UnachievableLens } from '#review-state/domain/review-state/review-state.model.ts';

export const parseUnachievableLens = (value: unknown): UnachievableLens | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { lens: rawLens, order, reason, detail } = value;
  const lens = oneOf(REVIEW_LENSES, rawLens);
  const isValid =
    lens !== undefined &&
    isCount(order) &&
    typeof reason === 'string' &&
    reason !== '' &&
    (detail === undefined || typeof detail === 'string');
  if (!isValid) {
    return undefined;
  }
  return { lens, order, reason, ...(typeof detail === 'string' ? { detail } : {}) };
};
