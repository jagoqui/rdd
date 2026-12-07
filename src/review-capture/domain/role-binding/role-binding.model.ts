import type { Rejection } from '#review-capture/domain/admission/admission.model.ts';
import type { CaptureRole } from '#review-capture/domain/capture-role/capture-role.model.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

export interface RoleBinding {
  readonly lineage: string;
  readonly revision: string;
  readonly subjectHash: string;
  readonly role: CaptureRole;
  readonly lens?: string;
  readonly order?: number;
}

export type LensBindingOutcome =
  | { readonly kind: 'bound'; readonly lens: ReviewLens; readonly order: number }
  | Rejection;
