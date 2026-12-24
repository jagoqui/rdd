import type {
  EscalationView,
  ReviewedTarget,
  ReviewTier,
  RiskReasonView,
} from '#review-start/domain/start-result/start-record.model.ts';
import type { RefusalReasonCode } from '#review-start/domain/start-result/start-result.model.ts';
import type {
  UntrackedDeclaration,
  UntrackedInventoryView,
} from '#shared/domain/untracked-declaration/untracked-declaration.model.ts';

export interface StartAssessmentInput {
  readonly baseRef?: string;
  readonly committedOnly?: boolean;
  readonly workspaceOverlay?: boolean;
  readonly untracked?: UntrackedDeclaration;
  readonly projection?: 'workspace' | 'staged';
  readonly escalateItem?: number | string;
  readonly escalateReason?: string;
  readonly agent?: string;
}

export type StartSuppression = 'boundary_reaches_head' | 'passive_delta';

export interface StartAssessment {
  readonly risk: ReviewTier;
  readonly reasons: ReadonlyArray<RiskReasonView>;
  readonly changedPaths: number;
  readonly changedLines: number;
  readonly candidate: ReviewedTarget;
  readonly consumed: boolean;
  // Set when the candidate only extends an acknowledged boundary (RF-A4); `consumed` stays the exact burn.
  readonly suppression?: StartSuppression;
  readonly escalation?: EscalationView;
}

export type StartAssessmentOutcome =
  | { readonly kind: 'assessed'; readonly assessment: StartAssessment }
  | { readonly kind: 'refused'; readonly reason: RefusalReasonCode; readonly untracked?: UntrackedInventoryView };

export interface StartAssessor {
  readonly assess: (input: StartAssessmentInput) => Promise<StartAssessmentOutcome>;
}
