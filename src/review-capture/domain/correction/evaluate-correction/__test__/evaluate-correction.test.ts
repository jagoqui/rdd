import { createCorrectionInput } from '#review-capture/domain/correction/correction.mock.ts';
import type { CorrectionEvaluation, CorrectionInput } from '#review-capture/domain/correction/correction.model.ts';
import { evaluateCorrection } from '#review-capture/domain/correction/evaluate-correction/evaluate-correction.ts';

interface Case {
  readonly name: string;
  readonly input: Partial<CorrectionInput>;
  readonly expected: CorrectionEvaluation;
}

const GENESIS = ['internal/widget/widget.go', 'src/app/service.ts', 'lib/calc.py'];

const cases: ReadonlyArray<Case> = [
  {
    name: 'a correction inside the original paths and the budget is within budget',
    input: {},
    expected: { outcome: 'within_budget', actualLines: 6 },
  },
  {
    name: 'an actual size equal to the budget is within budget',
    input: { budget: 6, proposedLines: 6, actualChangedLines: 6 },
    expected: { outcome: 'within_budget', actualLines: 6 },
  },
  {
    name: 'an actual size smaller than the forecast is within budget',
    input: { proposedLines: 6, actualChangedLines: 2 },
    expected: { outcome: 'within_budget', actualLines: 2 },
  },
  {
    name: 'an actual size larger than the forecast but inside the budget is within budget',
    input: { budget: 10, proposedLines: 2, actualChangedLines: 9 },
    expected: { outcome: 'within_budget', actualLines: 9 },
  },
  {
    name: 'an actual size one above the budget is over budget',
    input: { budget: 6, proposedLines: 6, actualChangedLines: 7 },
    expected: { outcome: 'over_budget', actualLines: 7, budget: 6 },
  },
  {
    name: 'a zero budget refuses any changed line',
    input: { budget: 0, proposedLines: 0, actualChangedLines: 1 },
    expected: { outcome: 'over_budget', actualLines: 1, budget: 0 },
  },
  {
    name: 'a forecast above the budget is over budget even when the actual size fits',
    input: { budget: 4, proposedLines: 5, actualChangedLines: 3 },
    expected: { outcome: 'over_budget', actualLines: 3, budget: 4 },
  },
  {
    name: 'a negative measurement fails closed as over budget',
    input: { actualChangedLines: -1 },
    expected: { outcome: 'over_budget', actualLines: -1, budget: 10 },
  },
  {
    name: 'a fractional measurement fails closed as over budget',
    input: { actualChangedLines: 1.5 },
    expected: { outcome: 'over_budget', actualLines: 1.5, budget: 10 },
  },
  {
    name: 'a not-a-number measurement fails closed as over budget',
    input: { actualChangedLines: Number.NaN },
    expected: { outcome: 'over_budget', actualLines: Number.NaN, budget: 10 },
  },
  {
    name: 'a path outside the original candidate is out of scope',
    input: { originalPaths: GENESIS, correctedPaths: ['internal/widget/helper.go'] },
    expected: { outcome: 'out_of_scope', outsidePaths: ['internal/widget/helper.go'] },
  },
  {
    name: 'a companion test file of a reviewed path is out of scope in F1',
    input: { originalPaths: GENESIS, correctedPaths: ['internal/widget/widget_windows_test.go'] },
    expected: { outcome: 'out_of_scope', outsidePaths: ['internal/widget/widget_windows_test.go'] },
  },
  {
    name: 'a spec file beside a reviewed path is out of scope in F1',
    input: { originalPaths: GENESIS, correctedPaths: ['src/app/service.spec.ts'] },
    expected: { outcome: 'out_of_scope', outsidePaths: ['src/app/service.spec.ts'] },
  },
  {
    name: 'an unrelated test path is out of scope',
    input: { originalPaths: GENESIS, correctedPaths: ['cmd/other/main_test.go'] },
    expected: { outcome: 'out_of_scope', outsidePaths: ['cmd/other/main_test.go'] },
  },
  {
    name: 'a correction naming a reviewed path and an unreviewed path reports only the unreviewed one',
    input: { originalPaths: GENESIS, correctedPaths: ['lib/calc.py', 'lib/test_calc.py', 'zzz.txt'] },
    expected: { outcome: 'out_of_scope', outsidePaths: ['lib/test_calc.py', 'zzz.txt'] },
  },
  {
    name: 'a path differing only by case is outside the original paths',
    input: { originalPaths: ['src/a.ts'], correctedPaths: ['src/A.ts'] },
    expected: { outcome: 'out_of_scope', outsidePaths: ['src/A.ts'] },
  },
  {
    name: 'scope is judged before the budget, as the reference does',
    input: { budget: 2, proposedLines: 2, actualChangedLines: 99, originalPaths: GENESIS, correctedPaths: ['x.go'] },
    expected: { outcome: 'out_of_scope', outsidePaths: ['x.go'] },
  },
  {
    name: 'a correction that touches no path is an empty correction',
    input: { correctedPaths: [], actualChangedLines: 0 },
    expected: { outcome: 'empty_correction' },
  },
  {
    name: 'emptiness is judged before scope and budget',
    input: { budget: 0, proposedLines: 9, actualChangedLines: 50, originalPaths: [], correctedPaths: [] },
    expected: { outcome: 'empty_correction' },
  },
  {
    name: 'a mode-only correction touching a reviewed path with zero measured lines is within budget',
    input: { proposedLines: 1, actualChangedLines: 0, correctedPaths: ['src/b.ts'] },
    expected: { outcome: 'within_budget', actualLines: 0 },
  },
];

describe('evaluateCorrection', () => {
  it.each(cases)('$name', ({ input, expected }) => {
    expect(evaluateCorrection(createCorrectionInput(input))).toEqual(expected);
  });

  it('keeps every corrected path of the original candidate when the whole candidate is corrected', () => {
    const paths = ['a', 'b', 'c'];

    expect(evaluateCorrection(createCorrectionInput({ originalPaths: paths, correctedPaths: paths }))).toEqual({
      outcome: 'within_budget',
      actualLines: 6,
    });
  });
});
