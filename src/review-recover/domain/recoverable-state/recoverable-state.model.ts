import type { RECOVER_DISPOSITIONS } from '#review-recover/domain/recover-request/recover-request.constants.ts';

export type RecoverDisposition = (typeof RECOVER_DISPOSITIONS)[number];

export interface RecoverTarget {
  readonly kind: 'current-changes' | 'base-diff' | 'fix-diff' | 'base-workspace-overlay';
  readonly projection?: 'staged';
  readonly baseRef?: string;
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly identity: string;
  readonly pathsDigest: string;
}

interface RecoverRoleModel {
  readonly model: string;
  readonly reasoningEffort?: string;
}

interface RecoverReviewer {
  readonly baseUrl: string;
  readonly temperature: number;
  readonly roles: {
    readonly lens: RecoverRoleModel;
    readonly refuter: RecoverRoleModel;
    readonly validator: RecoverRoleModel;
  };
}

// The slice of a review state `recover` reads: structural, so the persisted state satisfies it without a mapping.
export interface RecoverableState {
  readonly lineage: string;
  readonly status: 'reviewing' | 'correction_required' | 'validating' | 'escalated' | 'approved' | 'invalidated';
  readonly worktree: string;
  readonly target: RecoverTarget;
  readonly tier: 'passive' | 'medium' | 'high';
  readonly lenses: ReadonlyArray<'risk' | 'resilience' | 'readability' | 'reliability'>;
  readonly lensesReason?: string;
  readonly escalation?: { readonly item: number; readonly id: string; readonly reason: string };
  readonly reviewer?: RecoverReviewer;
  readonly agent?: string;
  readonly consentChannel: 'relay' | 'elicitation' | 'none';
}

// What a successor is created from: the inherited review context plus the provenance that makes it a recovery.
export interface SuccessorRequest {
  readonly lineage: string;
  readonly status: 'reviewing';
  readonly worktree: string;
  readonly target: RecoverTarget;
  readonly tier: RecoverableState['tier'];
  readonly lenses: RecoverableState['lenses'];
  readonly lensesReason?: string;
  readonly escalation?: NonNullable<RecoverableState['escalation']>;
  readonly reviewer?: RecoverReviewer;
  readonly correctionBudget: number;
  readonly changedLines: number;
  readonly agent?: string;
  readonly consentChannel: RecoverableState['consentChannel'];
  readonly recovery: {
    readonly predecessorLineage: string;
    readonly predecessorRevision: string;
    readonly disposition: RecoverDisposition;
    readonly reason: string;
    readonly actor: string;
    readonly authorizationSha256: string;
    readonly recoveredAt: string;
  };
}
