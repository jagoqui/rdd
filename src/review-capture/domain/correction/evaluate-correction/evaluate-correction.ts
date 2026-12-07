import type { CorrectionEvaluation, CorrectionInput } from '#review-capture/domain/correction/correction.model.ts';

const isMeasured = (lines: number): boolean => Number.isInteger(lines) && lines >= 0;

export const evaluateCorrection = ({
  budget,
  proposedLines,
  actualChangedLines,
  originalPaths,
  correctedPaths,
}: CorrectionInput): CorrectionEvaluation => {
  if (correctedPaths.length === 0) {
    return { outcome: 'empty_correction' };
  }
  const original = new Set(originalPaths);
  const outsidePaths = correctedPaths.filter((path) => !original.has(path));
  if (outsidePaths.length > 0) {
    return { outcome: 'out_of_scope', outsidePaths };
  }
  if (!isMeasured(actualChangedLines) || actualChangedLines > budget || proposedLines > budget) {
    return { outcome: 'over_budget', actualLines: actualChangedLines, budget };
  }
  return { outcome: 'within_budget', actualLines: actualChangedLines };
};
