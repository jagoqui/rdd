import type { Rejection } from '#review-capture/domain/admission/admission.model.ts';
import type { CaptureRecord, RecordStatus } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type {
  CAPTURE_OPERATION_IDS,
  CAPTURE_WIRE_REFUSALS,
  CAPTURE_WIRE_REJECTIONS,
} from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

export type CaptureWireOperation = (typeof CAPTURE_OPERATION_IDS)[keyof typeof CAPTURE_OPERATION_IDS];
export type CaptureWireRefusal = (typeof CAPTURE_WIRE_REFUSALS)[number];
export type CaptureWireRejection = (typeof CAPTURE_WIRE_REJECTIONS)[number];

export type RecordedOutcome = 'captured' | 'planned' | 'inconclusive' | 'declared' | 'unchanged' | 'withdrawn';

export interface RecordedWire {
  readonly schema: 'rdd.review-capture-recorded/v1';
  readonly operation: CaptureWireOperation;
  readonly outcome: RecordedOutcome;
  readonly lineage_id: string;
  readonly state?: RecordStatus;
  readonly phase_revision?: string;
  readonly store_revision?: string;
  readonly removed?: boolean;
  readonly validator_attempts?: number;
}

export interface RejectedWire {
  readonly schema: 'rdd.review-capture-rejected/v1';
  readonly operation: CaptureWireOperation;
  readonly lineage_id: string;
  readonly outcome: 'rejected';
  readonly reason: CaptureWireRejection;
}

export interface RefusedWire {
  readonly schema: 'rdd.review-capture-refused/v1';
  readonly operation: CaptureWireOperation;
  readonly lineage_id: string;
  readonly outcome: 'refused';
  readonly reason: CaptureWireRefusal;
}

export interface UnavailableWire {
  readonly schema: 'rdd.review-capture-unavailable/v1';
  readonly operation: CaptureWireOperation;
  readonly lineage_id: string;
  readonly outcome: 'unavailable';
  readonly reason: string;
}

export type CaptureWire = RecordedWire | RejectedWire | RefusedWire | UnavailableWire;

export interface DryRunWire {
  readonly schema: 'rdd.review-capture-result-dry-run/v1';
  readonly operation: 'review/capture-result';
  readonly validation: 'accepted';
  readonly lineage_id: string;
  readonly lens: ReviewLens;
  readonly selected_order: number;
  readonly subject_hash: string;
  readonly admission_decision: 'completed';
}

export interface DryRunInput {
  readonly lineage: string;
  readonly lens: ReviewLens;
  readonly order: number;
  readonly subjectHash: string;
}

export type RoleCaptureOutcome =
  | { readonly kind: 'captured'; readonly record: CaptureRecord }
  | { readonly kind: 'rejected'; readonly rejection: Rejection }
  | { readonly kind: 'refused'; readonly reason: CaptureWireRefusal }
  | { readonly kind: 'unavailable'; readonly reason: string };

export type CorrectionPlanCaptureOutcome =
  | { readonly kind: 'planned'; readonly record: CaptureRecord }
  | { readonly kind: 'rejected'; readonly reason: 'not_integer' | 'not_positive' }
  | { readonly kind: 'refused'; readonly reason: CaptureWireRefusal };

export type ValidationCaptureOutcome =
  | { readonly kind: 'captured'; readonly record: CaptureRecord }
  | { readonly kind: 'inconclusive'; readonly record: CaptureRecord }
  | { readonly kind: 'rejected'; readonly rejection: Rejection }
  | { readonly kind: 'refused'; readonly reason: CaptureWireRefusal }
  | { readonly kind: 'unavailable'; readonly reason: string };

export type DeclareCaptureOutcome =
  | { readonly kind: 'declared'; readonly record: CaptureRecord }
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'refused'; readonly reason: CaptureWireRefusal };

export type WithdrawCaptureOutcome =
  | { readonly kind: 'withdrawn'; readonly removed: true; readonly record: CaptureRecord }
  | { readonly kind: 'withdrawn'; readonly removed: false }
  | { readonly kind: 'refused'; readonly reason: CaptureWireRefusal };
