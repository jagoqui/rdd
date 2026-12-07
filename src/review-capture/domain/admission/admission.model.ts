import type { REJECTION_REASONS } from '#review-capture/domain/admission/admission.constants.ts';
import type { CaptureRole } from '#review-capture/domain/capture-role/capture-role.model.ts';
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
