import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { TARGET_KINDS } from '#review-state/domain/review-state/review-state.constants.ts';
import type { ReviewTarget } from '#review-state/domain/review-state/review-state.model.ts';

export const parseTarget = (value: unknown): ReviewTarget | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { kind, baseRef, baseTree, candidateTree, identity, pathsDigest } = value;
  const parsedKind = TARGET_KINDS.find((option) => option === kind);
  const isValid =
    parsedKind !== undefined &&
    typeof baseTree === 'string' &&
    typeof candidateTree === 'string' &&
    typeof identity === 'string' &&
    typeof pathsDigest === 'string' &&
    (baseRef === undefined || typeof baseRef === 'string');
  if (!isValid) {
    return undefined;
  }
  return {
    kind: parsedKind,
    ...(typeof baseRef === 'string' ? { baseRef } : {}),
    baseTree,
    candidateTree,
    identity,
    pathsDigest,
  };
};
