import type { CaptureRefusal } from '#review-capture/application/capture/capture.model.ts';
import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { UnachievableRefusal } from '#review-capture/domain/reduction/plan-unachievable/plan-unachievable.model.ts';
import type { LensSlotRequest } from '#review-capture/domain/role-binding/role-binding.model.ts';

export interface DeclareUnachievableRequest extends LensSlotRequest {
  readonly reason: string;
  readonly detail?: string;
}

export type DeclareUnachievableOutcome =
  | { readonly kind: 'declared'; readonly record: CaptureRecord }
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'refused'; readonly reason: CaptureRefusal | UnachievableRefusal };
