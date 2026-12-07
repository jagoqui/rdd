import type { CapturePorts, CaptureRefusal } from '#review-capture/application/capture/capture.model.ts';
import type { CorrectionFreezer } from '#review-capture/application/ports/correction-freezer.port.ts';
import type { Rejection } from '#review-capture/domain/admission/admission.model.ts';
import type { CaptureRecord, CaptureUpdate } from '#review-capture/domain/capture-record/capture-record.model.ts';

export interface ValidationPorts extends CapturePorts {
  readonly freezer: CorrectionFreezer;
}

export interface ValidationCaptureRequest {
  readonly lineage: string;
  readonly phaseRevision: string;
  readonly requestHash: string;
}

export type ValidationRefusal = CaptureRefusal | 'validator_attempts_exhausted' | 'empty_correction';

export type ValidationDecision =
  | { readonly kind: 'next'; readonly update: CaptureUpdate }
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'refused'; readonly reason: ValidationRefusal };

export type ValidationStep = (record: CaptureRecord) => ValidationDecision;

export type ValidationCommit =
  | { readonly kind: 'committed'; readonly record: CaptureRecord }
  | { readonly kind: 'unchanged'; readonly record: CaptureRecord }
  | { readonly kind: 'refused'; readonly reason: ValidationRefusal };

export type CaptureValidationOutcome =
  | { readonly kind: 'captured'; readonly record: CaptureRecord }
  | { readonly kind: 'inconclusive'; readonly record: CaptureRecord; readonly reason: string }
  | { readonly kind: 'rejected'; readonly rejection: Rejection }
  | { readonly kind: 'refused'; readonly reason: ValidationRefusal }
  | { readonly kind: 'unavailable'; readonly reason: string };
