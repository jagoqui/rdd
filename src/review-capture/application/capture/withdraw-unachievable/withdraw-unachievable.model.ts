import type { CaptureRefusal } from '#review-capture/application/capture/capture.model.ts';
import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { UnachievableRefusal } from '#review-capture/domain/reduction/plan-unachievable/plan-unachievable.model.ts';
import type { LensSlotRequest } from '#review-capture/domain/role-binding/role-binding.model.ts';

export type WithdrawUnachievableRequest = LensSlotRequest;

export type WithdrawUnachievableOutcome =
  | { readonly kind: 'withdrawn'; readonly removed: true; readonly record: CaptureRecord }
  | { readonly kind: 'withdrawn'; readonly removed: false }
  | { readonly kind: 'refused'; readonly reason: CaptureRefusal | UnachievableRefusal };
