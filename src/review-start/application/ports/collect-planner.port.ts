import type { CollectInputSpec } from '#review-start/domain/start-result/collect-transition/collect-transition.model.ts';
import type { CollectReasonCode, StopReasonCode } from '#review-start/domain/start-result/start-result.model.ts';

export type CollectPlanView =
  | {
      readonly kind: 'collect';
      readonly reason: CollectReasonCode;
      readonly revision: string;
      readonly inputs: ReadonlyArray<CollectInputSpec>;
    }
  | { readonly kind: 'stop'; readonly reason: StopReasonCode; readonly revision: string };

export interface CollectPlanner {
  readonly plan: (lineage: string) => Promise<CollectPlanView | undefined>;
}
