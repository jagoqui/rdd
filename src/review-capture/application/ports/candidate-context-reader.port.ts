import type { CandidateContext } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import type { ContextLimits } from '#review-capture/domain/context-limits/context-limits.model.ts';

export type CandidateContextOutcome =
  | { readonly kind: 'ready'; readonly context: CandidateContext }
  | { readonly kind: 'over_budget'; readonly bytes: number }
  | { readonly kind: 'unreadable'; readonly reason: string };

export interface CandidateContextReader {
  readonly read: (target: CandidateTarget, limits: ContextLimits) => Promise<CandidateContextOutcome>;
}
