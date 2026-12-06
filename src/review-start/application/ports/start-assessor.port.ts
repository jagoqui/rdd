import type {
  EscalationView,
  ReviewedTarget,
  ReviewTier,
  RiskReasonView,
} from '#review-start/domain/start-result/start-record.model.ts';
import type { RefusalReasonCode } from '#review-start/domain/start-result/start-result.model.ts';

export interface StartAssessmentInput {
  readonly baseRef?: string;
  readonly committedOnly?: boolean;
  readonly escalateItem?: number | string;
  readonly escalateReason?: string;
  readonly agent?: string;
}

export interface StartAssessment {
  readonly risk: ReviewTier;
  readonly reasons: ReadonlyArray<RiskReasonView>;
  readonly changedPaths: number;
  readonly changedLines: number;
  readonly candidate: ReviewedTarget;
  readonly consumed: boolean;
  readonly escalation?: EscalationView;
}

export type StartAssessmentOutcome =
  | { readonly kind: 'assessed'; readonly assessment: StartAssessment }
  | { readonly kind: 'refused'; readonly reason: RefusalReasonCode };

export interface StartAssessor {
  readonly assess: (input: StartAssessmentInput) => Promise<StartAssessmentOutcome>;
}
