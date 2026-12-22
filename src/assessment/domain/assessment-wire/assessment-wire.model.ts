export interface TransitionArgument {
  readonly name: string;
  readonly value: string;
  readonly token: string;
}

export interface NextTransition {
  readonly operation: 'review.status';
  readonly command: string;
  readonly arguments: ReadonlyArray<TransitionArgument>;
}

export interface WireReason {
  readonly code: string;
  readonly path?: string;
  readonly detail?: string;
}

export interface WireCandidate {
  readonly kind: 'current-changes' | 'base-diff' | 'base-workspace-overlay';
  readonly base_ref?: string;
  readonly consumed: boolean;
}

export interface AssessmentWire {
  readonly schema: 'rdd.review-assessment/v1';
  readonly risk: 'passive' | 'medium' | 'high';
  readonly reasons: ReadonlyArray<WireReason>;
  readonly changed_paths: number;
  readonly changed_lines: number;
  readonly candidate: WireCandidate;
  readonly review_due: boolean;
  readonly review_due_reason: 'high_risk' | 'under_budget' | 'passive' | 'already_reviewed';
  readonly escalation?: { readonly item: number; readonly id: string };
  readonly next_transition?: NextTransition;
}

export interface NextTransitionRequest {
  readonly agent?: string;
  readonly baseRef?: string;
}
