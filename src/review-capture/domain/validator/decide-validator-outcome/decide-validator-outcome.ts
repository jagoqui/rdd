import type { ValidatorCheck, ValidatorOutcome } from '#review-capture/domain/validator/validator.model.ts';

export const decideValidatorOutcome = (
  originalCriteria: ValidatorCheck,
  correctionRegression: ValidatorCheck,
): ValidatorOutcome => {
  if (originalCriteria.inspection.unavailable || correctionRegression.inspection.unavailable) {
    return 'inconclusive';
  }
  return originalCriteria.passed && correctionRegression.passed ? 'passed' : 'failed';
};
