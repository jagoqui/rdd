import type { CaptureRecord, CaptureUpdate } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { LensSlotRequest } from '#review-capture/domain/role-binding/role-binding.model.ts';

export type UnachievableIntent =
  | { readonly kind: 'declare'; readonly reason: string; readonly detail?: string }
  | { readonly kind: 'withdraw' };

export interface UnachievablePlanInput {
  readonly record: CaptureRecord;
  readonly request: LensSlotRequest;
  readonly intent: UnachievableIntent;
}

export type UnachievableRefusal = 'capture_binding_mismatch' | 'slot_unavailable' | 'invalid_unachievable_declaration';

export type UnachievablePlan =
  | { readonly kind: 'write'; readonly update: CaptureUpdate }
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'refused'; readonly reason: UnachievableRefusal };
