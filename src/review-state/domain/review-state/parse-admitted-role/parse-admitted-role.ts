import { isCount } from '#review-state/domain/review-state/is-count/is-count.ts';
import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { oneOf } from '#review-state/domain/review-state/one-of/one-of.ts';
import { CAPTURE_ROLES, REVIEW_LENSES } from '#review-state/domain/review-state/review-state.constants.ts';
import type { AdmittedRole } from '#review-state/domain/review-state/review-state.model.ts';

const isText = (value: unknown): value is string => typeof value === 'string' && value !== '';

export const parseAdmittedRole = (value: unknown): AdmittedRole | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { role: rawRole, lens: rawLens, order, subjectHash, artifactDigest, resultHash, value: result } = value;
  const role = oneOf(CAPTURE_ROLES, rawRole);
  const lens = oneOf(REVIEW_LENSES, rawLens);
  const isLensValid = rawLens === undefined ? role !== 'lens' : lens !== undefined;
  const isValid =
    role !== undefined &&
    isLensValid &&
    isCount(order) &&
    isText(subjectHash) &&
    isText(artifactDigest) &&
    isText(resultHash) &&
    isRecord(result);
  if (!isValid) {
    return undefined;
  }
  return {
    role,
    ...(lens === undefined ? {} : { lens }),
    order,
    subjectHash,
    artifactDigest,
    resultHash,
    value: result,
  };
};
