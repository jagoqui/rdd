import { decideValidatorOutcome } from '#review-capture/domain/validator/decide-validator-outcome/decide-validator-outcome.ts';
import type { ValidatorCheck } from '#review-capture/domain/validator/validator.model.ts';

const check = (passed: boolean, unavailable = false): ValidatorCheck => ({
  passed,
  evidence: ['e'],
  regressions: [],
  inspection: { unavailable },
});

describe('decideValidatorOutcome', () => {
  it.each([
    [true, true, 'passed'],
    [true, false, 'failed'],
    [false, true, 'failed'],
    [false, false, 'failed'],
  ] as const)('answers original %s and regression %s as %s', (original, regression, expected) => {
    expect(decideValidatorOutcome(check(original), check(regression))).toBe(expected);
  });

  it.each([
    ['the original criteria', check(true, true), check(true)],
    ['the correction regression', check(true), check(false, true)],
    ['both checks', check(false, true), check(false, true)],
  ])('is inconclusive when %s could not be inspected, whatever passed says', (_name, original, regression) => {
    expect(decideValidatorOutcome(original, regression)).toBe('inconclusive');
  });
});
