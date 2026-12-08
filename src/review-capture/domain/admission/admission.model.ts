import type { REJECTION_REASONS } from '#review-capture/domain/admission/admission.constants.ts';
import type { CaptureRole } from '#review-capture/domain/capture-role/capture-role.model.ts';
import type { LensFinding } from '#review-capture/domain/lens-result/lens-result.model.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

export type RejectionReason = (typeof REJECTION_REASONS)[number];

export interface AdmittedRoleValue {
  readonly role: CaptureRole;
  readonly lens?: ReviewLens;
  readonly order: number;
  readonly subjectHash: string;
  readonly artifactDigest: string;
  readonly resultHash: string;
  readonly value: Record<string, unknown>;
}

export type AdmissionDecision =
  | { readonly kind: 'admitted'; readonly role: AdmittedRoleValue }
  | { readonly kind: 'rejected'; readonly reason: RejectionReason; readonly detail?: string };

export type Rejection = Extract<AdmissionDecision, { readonly kind: 'rejected' }>;

export interface ReferenceToken {
  readonly value: string;
  readonly quoted: boolean;
}

export type PathReference =
  | { readonly kind: 'none' }
  | { readonly kind: 'path'; readonly path: string }
  | { readonly kind: 'malformed' };

export interface FindingScopeInput {
  readonly findings: ReadonlyArray<LensFinding>;
  readonly manifestPaths: ReadonlyArray<string>;
  readonly isKnownPath: (path: string) => boolean;
}
