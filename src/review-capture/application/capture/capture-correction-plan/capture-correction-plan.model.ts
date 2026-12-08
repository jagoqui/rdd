import type { CaptureRefusal } from '#review-capture/application/capture/capture.model.ts';
import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';

export interface CorrectionPlanCaptureRequest {
  readonly lineage: string;
  readonly phaseRevision: string;
  readonly requestHash: string;
  readonly correctionLines: number;
}

export type CorrectionPlanRefusal = CaptureRefusal | 'correction_budget_exceeded';

export type CaptureCorrectionPlanOutcome =
  | { readonly kind: 'planned'; readonly record: CaptureRecord }
  | { readonly kind: 'rejected'; readonly reason: 'not_integer' | 'not_positive' }
  | { readonly kind: 'refused'; readonly reason: CorrectionPlanRefusal };
