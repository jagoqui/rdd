import type { ApprovedAuthority } from '#review-acknowledge/domain/approved-authority/approved-authority.model.ts';

export type DiscardOutcome<Refusal> =
  | { readonly kind: 'discarded'; readonly record: ApprovedAuthority }
  | { readonly kind: 'refused'; readonly refusal: Refusal }
  | { readonly kind: 'stale'; readonly revision: string }
  | { readonly kind: 'missing' };

export interface ApprovedAuthorityStore {
  readonly discard: <Refusal>(
    lineage: string,
    expectedRevision: string,
    beforeRemoval: (record: ApprovedAuthority) => Promise<Refusal | undefined>,
  ) => Promise<DiscardOutcome<Refusal>>;
}

export interface ConsumptionRecorder {
  readonly record: (consumption: {
    readonly identity: string;
    readonly lineage: string;
    readonly worktree: string;
  }) => Promise<void>;
}

export interface CorrectedCandidateReader {
  readonly currentIdentity: (corrected: {
    readonly worktree: string;
    readonly baseTree: string;
    readonly snapshot: string;
  }) => Promise<string | undefined>;
}

export interface AcknowledgePorts {
  readonly store: ApprovedAuthorityStore;
  readonly consumption: ConsumptionRecorder;
  readonly corrected: CorrectedCandidateReader;
}
