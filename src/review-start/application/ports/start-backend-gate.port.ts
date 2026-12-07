import type { StartReviewerBackend } from '#review-start/domain/start-result/start-record.model.ts';

export type StartBackendDecision =
  | { readonly kind: 'ready'; readonly backend: StartReviewerBackend }
  | { readonly kind: 'unavailable'; readonly reason: string };

export interface StartBackendGate {
  readonly resolve: () => Promise<StartBackendDecision>;
}
