import type {
  CAPTURE_ROLES,
  CONSENT_CHANNELS,
  RECOVERY_DISPOSITIONS,
  REVIEW_LENSES,
  REVIEW_RECORD_SCHEMA,
  REVIEW_STATE_SCHEMA,
  REVIEW_STATUSES,
  REVIEW_TIERS,
  TARGET_KINDS,
} from '#review-state/domain/review-state/review-state.constants.ts';

export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
export type TargetKind = (typeof TARGET_KINDS)[number];
export type ReviewTier = (typeof REVIEW_TIERS)[number];
export type ReviewLens = (typeof REVIEW_LENSES)[number];
export type ConsentChannel = (typeof CONSENT_CHANNELS)[number];
export type CaptureRole = (typeof CAPTURE_ROLES)[number];
export type RecoveryDisposition = (typeof RECOVERY_DISPOSITIONS)[number];

export interface ReviewTarget {
  readonly kind: TargetKind;
  // Only `staged` is ever stored: an absent projection is the workspace, so older records keep their bytes.
  readonly projection?: 'staged';
  readonly baseRef?: string;
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly identity: string;
  readonly pathsDigest: string;
}

export interface ReviewEscalation {
  readonly item: number;
  readonly id: string;
  readonly reason: string;
}

export interface ReviewerRoleModelState {
  readonly model: string;
  readonly reasoningEffort?: string;
}

export interface ReviewerBackendState {
  readonly baseUrl: string;
  readonly temperature: number;
  readonly roles: {
    readonly lens: ReviewerRoleModelState;
    readonly refuter: ReviewerRoleModelState;
    readonly validator: ReviewerRoleModelState;
  };
}

export interface AdmittedRole {
  readonly role: CaptureRole;
  readonly lens?: ReviewLens;
  readonly order: number;
  readonly subjectHash: string;
  readonly artifactDigest: string;
  readonly resultHash: string;
  readonly value: Record<string, unknown>;
}

export interface ReviewCorrection {
  readonly proposedLines: number;
  readonly snapshot?: string;
  readonly actualLines?: number;
  readonly fixDeltaHash?: string;
}

export interface UnachievableLens {
  readonly lens: ReviewLens;
  readonly order: number;
  readonly reason: string;
  readonly detail?: string;
}

export interface ReopenedResultRef {
  readonly role: CaptureRole;
  readonly lens?: ReviewLens;
  readonly order: number;
  readonly subjectHash: string;
  readonly artifactDigest: string;
  readonly resultHash: string;
}

// Payload-free audit of a maintainer reopening admitted results: only hashes of what was quarantined survive.
export interface ResultReopen {
  readonly reason: string;
  readonly actor: string;
  readonly previousRevision: string;
  readonly quarantineLenses: ReadonlyArray<ReviewLens>;
  readonly removed: ReadonlyArray<ReopenedResultRef>;
  readonly reopenedAt: string;
}

// Provenance of a successor lineage created by `recover`. Only the hash of the maintainer authorization is kept, never
// its text. It is part of the immutable binding: the same successor id with other provenance is a different authority.
export interface RecoveryProvenance {
  readonly predecessorLineage: string;
  readonly predecessorRevision: string;
  readonly disposition: RecoveryDisposition;
  readonly reason: string;
  readonly actor: string;
  readonly authorizationSha256: string;
  readonly recoveredAt: string;
}

export interface ReviewCapture {
  readonly phaseEpoch: number;
  readonly admittedRoles: ReadonlyArray<AdmittedRole>;
  readonly fixFindingIds: ReadonlyArray<string>;
  readonly correction?: ReviewCorrection;
  readonly validatorAttempts: ReadonlyArray<string>;
  readonly unachievable: ReadonlyArray<UnachievableLens>;
}

export interface ReviewState {
  readonly schema: typeof REVIEW_STATE_SCHEMA;
  readonly lineage: string;
  readonly status: ReviewStatus;
  readonly worktree: string;
  readonly target: ReviewTarget;
  readonly tier: ReviewTier;
  readonly lenses: ReadonlyArray<ReviewLens>;
  readonly lensesReason?: string;
  readonly escalation?: ReviewEscalation;
  readonly reviewer?: ReviewerBackendState;
  readonly capture?: ReviewCapture;
  readonly resultReopens?: ReadonlyArray<ResultReopen>;
  readonly recovery?: RecoveryProvenance;
  readonly correctionBudget: number;
  readonly changedLines: number;
  readonly agent?: string;
  readonly consentChannel: ConsentChannel;
  readonly acknowledgementToken?: string;
  readonly invalidationReason?: string;
  readonly createdAt: string;
}

export interface ReviewRecord {
  readonly schema: typeof REVIEW_RECORD_SCHEMA;
  readonly revision: string;
  readonly state: ReviewState;
}
