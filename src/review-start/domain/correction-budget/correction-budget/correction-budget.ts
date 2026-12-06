import {
  CORRECTION_BUDGET_CAP,
  CORRECTION_BUDGET_FLOOR,
} from '#review-start/domain/correction-budget/correction-budget.constants.ts';

export const correctionBudget = (changedLines: number): number => {
  if (!Number.isInteger(changedLines) || changedLines <= 0) {
    return 0;
  }
  const half = Math.ceil(changedLines / 2);
  return Math.min(CORRECTION_BUDGET_CAP, Math.max(CORRECTION_BUDGET_FLOOR, half));
};
