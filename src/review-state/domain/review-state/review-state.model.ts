import type {
  CONSENT_CHANNELS,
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

export interface ReviewTarget {
  readonly kind: TargetKind;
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
  readonly correctionBudget: number;
  readonly changedLines: number;
  readonly agent?: string;
  readonly consentChannel: ConsentChannel;
  readonly acknowledgementToken?: string;
  readonly createdAt: string;
}

export interface ReviewRecord {
  readonly schema: typeof REVIEW_RECORD_SCHEMA;
  readonly revision: string;
  readonly state: ReviewState;
}
