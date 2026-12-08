import fc from 'fast-check';

import { admitCorrectionLines } from '#review-capture/domain/correction-plan/admit-correction-lines/admit-correction-lines.ts';

describe('admitCorrectionLines', () => {
  it.each([
    [1, 1],
    [6, 10],
    [10, 10],
  ])('admits %s proposed lines with %s remaining', (proposedLines, remaining) => {
    expect(admitCorrectionLines({ proposedLines, remaining })).toEqual({ kind: 'admitted', lines: proposedLines });
  });

  it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'refuses %s as not an integer',
    (proposedLines) => {
      expect(admitCorrectionLines({ proposedLines, remaining: 10 })).toEqual({
        kind: 'rejected',
        reason: 'not_integer',
      });
    },
  );

  it.each([0, -1, -200])('refuses %s as not positive', (proposedLines) => {
    expect(admitCorrectionLines({ proposedLines, remaining: 10 })).toEqual({
      kind: 'rejected',
      reason: 'not_positive',
    });
  });

  it('refuses a forecast above the remaining budget', () => {
    expect(admitCorrectionLines({ proposedLines: 11, remaining: 10 })).toEqual({
      kind: 'rejected',
      reason: 'over_remaining',
    });
  });

  it('refuses every forecast when nothing remains', () => {
    expect(admitCorrectionLines({ proposedLines: 1, remaining: 0 })).toEqual({
      kind: 'rejected',
      reason: 'over_remaining',
    });
  });

  it('admits exactly the integers between one and the remaining budget', () => {
    fc.assert(
      fc.property(fc.double(), fc.integer({ min: 0, max: 400 }), (proposedLines, remaining) => {
        const admitted = Number.isInteger(proposedLines) && proposedLines > 0 && proposedLines <= remaining;

        expect(admitCorrectionLines({ proposedLines, remaining }).kind === 'admitted').toBe(admitted);
      }),
    );
  });
});
