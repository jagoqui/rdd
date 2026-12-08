import { correctionBudget } from '#review-start/domain/correction-budget/correction-budget/correction-budget.ts';

describe('correctionBudget', () => {
  it('keeps a zero budget for a zero-line candidate', () => {
    expect(correctionBudget(0)).toBe(0);
  });

  it.each([
    [1, 2],
    [2, 2],
    [3, 2],
    [4, 2],
    [5, 3],
    [10, 5],
    [11, 6],
    [100, 50],
  ])('gives %i changed lines a budget of %i (half rounded up, floor of two)', (changedLines, budget) => {
    expect(correctionBudget(changedLines)).toBe(budget);
  });

  it('caps the budget at 200', () => {
    expect(correctionBudget(399)).toBe(200);
    expect(correctionBudget(400)).toBe(200);
    expect(correctionBudget(401)).toBe(200);
    expect(correctionBudget(1_000_000)).toBe(200);
  });

  it.each([-1, -50, Number.NaN, 2.5, Number.POSITIVE_INFINITY])('gives the invalid count %s a zero budget', (count) => {
    expect(correctionBudget(count)).toBe(0);
  });
});
