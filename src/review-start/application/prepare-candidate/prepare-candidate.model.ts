import type { StartAssessment } from '#review-start/application/ports/start-assessor.port.ts';
import type { ReviewedTarget, ReviewLens } from '#review-start/domain/start-result/start-record.model.ts';
import type { RefusalReasonCode } from '#review-start/domain/start-result/start-result.model.ts';
import type {
  UntrackedDeclaration,
  UntrackedInventoryView,
} from '#shared/domain/untracked-declaration/untracked-declaration.model.ts';

export interface CandidateRequest {
  readonly baseRef?: string;
  readonly committedOnly?: boolean;
  readonly workspaceOverlay?: boolean;
  readonly untracked?: UntrackedDeclaration;
  readonly projection?: 'workspace' | 'staged';
  readonly escalateItem?: number | string;
  readonly escalateReason?: string;
  readonly agent?: string;
  readonly focus?: string;
  readonly lenses?: ReadonlyArray<string>;
  readonly lensesReason?: string;
  readonly locale?: string;
  readonly targetEvidence?: string;
}

export interface LensChoice {
  readonly lenses: ReadonlyArray<ReviewLens>;
  readonly lensesReason?: string;
}

export interface ReadyCandidate {
  readonly kind: 'ready';
  readonly assessment: StartAssessment;
  readonly choice: LensChoice;
}

export type BoundaryStopCode = 'acknowledged_predecessor_passive_delta' | 'acknowledged_boundary_reaches_head';

export type PreparedCandidate =
  | { readonly kind: 'refused'; readonly reason: RefusalReasonCode; readonly untracked?: UntrackedInventoryView }
  | { readonly kind: 'consumed'; readonly target: ReviewedTarget }
  | { readonly kind: 'boundary_stop'; readonly code: BoundaryStopCode; readonly target: ReviewedTarget }
  | ReadyCandidate;
