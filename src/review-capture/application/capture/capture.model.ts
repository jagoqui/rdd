import type { CAPTURE_REFUSALS } from '#review-capture/application/capture/capture.constants.ts';
import type { CandidateContextReader } from '#review-capture/application/ports/candidate-context-reader.port.ts';
import type { CaptureRecordStore } from '#review-capture/application/ports/capture-record-store.port.ts';
import type { ChangedLineIndexReader } from '#review-capture/application/ports/changed-line-index-reader.port.ts';
import type { RoleRunner } from '#review-capture/application/ports/role-runner.port.ts';
import type { TokenSource } from '#review-capture/application/ports/token-source.port.ts';
import type { Rejection } from '#review-capture/domain/admission/admission.model.ts';
import type { CaptureRecord, CaptureUpdate } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { ContextLimits } from '#review-capture/domain/context-limits/context-limits.model.ts';

export type CaptureRefusal = (typeof CAPTURE_REFUSALS)[number];

export interface RoleSchemaTexts {
  readonly lens: string;
  readonly refuter: string;
  readonly validator: string;
}

export interface CapturePorts {
  readonly store: CaptureRecordStore;
  readonly runner: RoleRunner;
  readonly contexts: CandidateContextReader;
  readonly changedLines: ChangedLineIndexReader;
  readonly tokens: TokenSource;
  readonly schemas: RoleSchemaTexts;
  readonly limits: ContextLimits;
}

export type CommitStep = (
  record: CaptureRecord,
) =>
  | { readonly kind: 'next'; readonly update: CaptureUpdate }
  | { readonly kind: 'refused'; readonly reason: CaptureRefusal };

export type CommitResult =
  | { readonly kind: 'committed'; readonly record: CaptureRecord }
  | { readonly kind: 'refused'; readonly reason: CaptureRefusal };

export type CaptureLensOutcome =
  | { readonly kind: 'captured'; readonly record: CaptureRecord }
  | { readonly kind: 'rejected'; readonly rejection: Rejection }
  | { readonly kind: 'refused'; readonly reason: CaptureRefusal }
  | { readonly kind: 'unavailable'; readonly reason: string };
