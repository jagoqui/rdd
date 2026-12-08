import type { AbandonableAuthority } from '#review-abandon/domain/abandonable-authority/abandonable-authority.model.ts';
import type { AbandonmentRecord } from '#review-abandon/domain/abandonment-record/abandonment-record.model.ts';

export type DiscardOutcome<Refusal> =
  | { readonly kind: 'discarded'; readonly record: AbandonableAuthority }
  | { readonly kind: 'refused'; readonly refusal: Refusal }
  | { readonly kind: 'stale'; readonly revision: string }
  | { readonly kind: 'missing' };

export interface AbandonmentStore {
  readonly discard: <Refusal>(
    lineage: string,
    expectedRevision: string,
    beforeRemoval: (record: AbandonableAuthority) => Promise<Refusal | undefined>,
  ) => Promise<DiscardOutcome<Refusal>>;
}

export interface AbandonmentRecorder {
  readonly record: (body: AbandonmentRecord) => Promise<void>;
}

export interface AbandonClock {
  readonly now: () => Date;
}

export interface AbandonPorts {
  readonly store: AbandonmentStore;
  readonly terminal: AbandonmentRecorder;
  readonly clock: AbandonClock;
}
