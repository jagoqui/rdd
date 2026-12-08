import { isCount } from '#review-state/domain/review-state/is-count/is-count.ts';
import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import type { ReviewCorrection } from '#review-state/domain/review-state/review-state.model.ts';

const isOptionalText = (value: unknown): boolean => value === undefined || typeof value === 'string';

export const parseCorrection = (value: unknown): ReviewCorrection | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { proposedLines, snapshot, actualLines, fixDeltaHash } = value;
  const isValid =
    isCount(proposedLines) &&
    isOptionalText(snapshot) &&
    (actualLines === undefined || isCount(actualLines)) &&
    isOptionalText(fixDeltaHash);
  if (!isValid) {
    return undefined;
  }
  return {
    proposedLines,
    ...(typeof snapshot === 'string' ? { snapshot } : {}),
    ...(isCount(actualLines) ? { actualLines } : {}),
    ...(typeof fixDeltaHash === 'string' ? { fixDeltaHash } : {}),
  };
};
