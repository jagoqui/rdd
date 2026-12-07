import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

export interface PlannedArgument {
  readonly name: string;
  readonly value: string;
}

export interface PlannedInput {
  readonly role: 'lens' | 'refuter' | 'validator' | 'correction_plan';
  readonly lens?: ReviewLens;
  readonly order?: number;
  readonly operation: string;
  readonly arguments: ReadonlyArray<PlannedArgument>;
}

export type CollectPlanReason =
  | 'reviewer_results_required'
  | 'provider_refuter_required'
  | 'correction_plan_required'
  | 'targeted_validation_required'
  | 'targeted_validation_inconclusive_recapture_required';

export type CollectPlanStop =
  | 'unachievable_lens_slot'
  | 'native_stop_required'
  | 'correction_request_unavailable'
  | 'captured_artifacts_unverifiable';

export type CollectPlan =
  | {
      readonly kind: 'collect';
      readonly reason: CollectPlanReason;
      readonly phaseRevision: string;
      readonly inputs: ReadonlyArray<PlannedInput>;
    }
  | { readonly kind: 'stop'; readonly reason: CollectPlanStop; readonly phaseRevision: string };
