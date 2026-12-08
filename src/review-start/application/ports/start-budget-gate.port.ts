import type { ReviewedTarget } from '#review-start/domain/start-result/start-record.model.ts';

export type StartBudgetDecision =
  | { readonly kind: 'within' }
  | { readonly kind: 'over_budget' }
  | { readonly kind: 'unreadable' };

export interface StartBudgetGate {
  readonly check: (target: ReviewedTarget) => Promise<StartBudgetDecision>;
}
