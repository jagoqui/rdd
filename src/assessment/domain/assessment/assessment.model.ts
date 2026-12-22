import type { EscalationItem } from '#assessment/domain/escalation/escalation.model.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

export type RiskLevel = 'passive' | 'medium' | 'high';

export type ReviewDueReason = 'high_risk' | 'under_budget' | 'passive' | 'already_reviewed';

export type CandidateKind = 'current-changes' | 'base-diff' | 'base-workspace-overlay';

export interface AssessmentCandidate {
  readonly kind: CandidateKind;
  readonly baseRef?: string;
  readonly consumed: boolean;
}

export interface AppliedEscalation {
  readonly item: EscalationItem;
  readonly reason: string;
}

export interface Assessment {
  readonly risk: RiskLevel;
  readonly reasons: ReadonlyArray<RiskReason>;
  readonly changedPaths: number;
  readonly changedLines: number;
  readonly candidate: AssessmentCandidate;
  readonly reviewDue: boolean;
  readonly reviewDueReason: ReviewDueReason;
  readonly escalation?: AppliedEscalation;
}
