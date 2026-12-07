import type { ReviewRecord, ReviewState } from '#review-state/domain/review-state/review-state.model.ts';

export type StartRequest = Omit<ReviewState, 'schema' | 'createdAt'>;

export type StartOutcome =
  | { readonly kind: 'created'; readonly record: ReviewRecord }
  | { readonly kind: 'replayed'; readonly record: ReviewRecord }
  | { readonly kind: 'occupied'; readonly lineage: string };

export type ReplaceOutcome =
  | { readonly kind: 'replaced'; readonly record: ReviewRecord }
  | { readonly kind: 'stale'; readonly revision: string }
  | { readonly kind: 'missing' };

export type DiscardOutcome<Refusal> =
  | { readonly kind: 'discarded'; readonly record: ReviewRecord }
  | { readonly kind: 'refused'; readonly refusal: Refusal }
  | { readonly kind: 'stale'; readonly revision: string }
  | { readonly kind: 'missing' };

export type BeforeRemoval<Refusal> = (record: ReviewRecord) => Promise<Refusal | undefined>;

export interface ReviewStateStore {
  readonly createOrReplayStart: (request: StartRequest) => Promise<StartOutcome>;
  readonly read: (lineage: string) => Promise<ReviewRecord | undefined>;
  readonly findActive: (input: {
    readonly worktree: string;
    readonly targetIdentity: string;
  }) => Promise<ReviewRecord | undefined>;
  readonly replace: (lineage: string, expectedRevision: string, next: ReviewState) => Promise<ReplaceOutcome>;
  readonly discard: <Refusal>(
    lineage: string,
    expectedRevision: string,
    beforeRemoval: BeforeRemoval<Refusal>,
  ) => Promise<DiscardOutcome<Refusal>>;
}
