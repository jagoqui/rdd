export type ReviewTier = 'passive' | 'medium' | 'high';

export type ReviewLens = 'risk' | 'resilience' | 'readability' | 'reliability';

export type TargetKind = 'current-changes' | 'base-diff' | 'fix-diff' | 'base-workspace-overlay';

export type RecordStatus =
  'reviewing' | 'correction_required' | 'validating' | 'escalated' | 'approved' | 'invalidated';

export interface ReviewedTarget {
  readonly kind: TargetKind;
  readonly projection?: 'staged';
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

export interface StartAdmittedRole {
  readonly role: 'lens' | 'refuter' | 'validator';
  readonly lens?: ReviewLens;
  readonly order: number;
  readonly subjectHash: string;
  readonly artifactDigest: string;
  readonly resultHash: string;
  readonly value: Record<string, unknown>;
}

export interface StartCorrection {
  readonly proposedLines: number;
  readonly snapshot?: string;
  readonly actualLines?: number;
  readonly fixDeltaHash?: string;
}

export interface StartUnachievableLens {
  readonly lens: ReviewLens;
  readonly order: number;
  readonly reason: string;
  readonly detail?: string;
}

export interface StartCapture {
  readonly phaseEpoch: number;
  readonly admittedRoles: ReadonlyArray<StartAdmittedRole>;
  readonly fixFindingIds: ReadonlyArray<string>;
  readonly correction?: StartCorrection;
  readonly validatorAttempts: ReadonlyArray<string>;
  readonly unachievable: ReadonlyArray<StartUnachievableLens>;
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
  readonly capture?: StartCapture;
  readonly correctionBudget: number;
  readonly changedLines: number;
  readonly agent?: string;
  readonly consentChannel: 'relay' | 'elicitation' | 'none';
  readonly acknowledgementToken?: string;
}

export interface StartRecord {
  readonly revision: string;
  readonly state: StartRecordState;
}
