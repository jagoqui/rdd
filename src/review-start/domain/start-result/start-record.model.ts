export type ReviewTier = 'passive' | 'medium' | 'high';

export type ReviewLens = 'risk' | 'resilience' | 'readability' | 'reliability';

export type TargetKind = 'current-changes' | 'base-diff';

export type RecordStatus =
  | 'reviewing'
  | 'correction_required'
  | 'validating'
  | 'escalated'
  | 'approved'
  | 'invalidated';

export interface ReviewedTarget {
  readonly kind: TargetKind;
  readonly baseRef?: string;
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly identity: string;
  readonly pathsDigest: string;
}

export interface RiskReasonView {
  readonly code: string;
  readonly path?: string;
  readonly detail?: string;
}

export interface EscalationView {
  readonly item: number;
  readonly id: string;
  readonly reason: string;
}

export interface StartReviewerRoleModel {
  readonly model: string;
  readonly reasoningEffort?: string;
}

export interface StartReviewerBackend {
  readonly baseUrl: string;
  readonly temperature: number;
  readonly roles: {
    readonly lens: StartReviewerRoleModel;
    readonly refuter: StartReviewerRoleModel;
    readonly validator: StartReviewerRoleModel;
  };
}

export interface StartRecordState {
  readonly lineage: string;
  readonly status: RecordStatus;
  readonly worktree: string;
  readonly target: ReviewedTarget;
  readonly tier: ReviewTier;
  readonly lenses: ReadonlyArray<ReviewLens>;
  readonly lensesReason?: string;
  readonly escalation?: EscalationView;
  readonly reviewer?: StartReviewerBackend;
  readonly correctionBudget: number;
  readonly changedLines: number;
  readonly agent?: string;
  readonly consentChannel: 'relay' | 'none';
  readonly acknowledgementToken?: string;
}

export interface StartRecord {
  readonly revision: string;
  readonly state: StartRecordState;
}
