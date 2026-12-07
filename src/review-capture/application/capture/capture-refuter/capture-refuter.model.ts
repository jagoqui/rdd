import type { CaptureRefusal } from '#review-capture/application/capture/capture.model.ts';
import type { Rejection } from '#review-capture/domain/admission/admission.model.ts';
import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';

export interface CaptureRefuterRequest {
  readonly lineage: string;
  readonly phaseRevision: string;
}

export type CaptureRefuterOutcome =
  | { readonly kind: 'captured'; readonly record: CaptureRecord }
  | { readonly kind: 'rejected'; readonly rejection: Rejection }
  | { readonly kind: 'refused'; readonly reason: CaptureRefusal }
  | { readonly kind: 'unavailable'; readonly reason: string };
