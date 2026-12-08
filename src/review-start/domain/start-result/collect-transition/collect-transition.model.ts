import type { ReviewedTarget, ReviewLens } from '#review-start/domain/start-result/start-record.model.ts';
import type { CollectRole } from '#review-start/domain/start-result/start-result.model.ts';
import type { TransitionInput } from '#shared/domain/transition/transition.model.ts';

export interface CollectBinding {
  readonly target: ReviewedTarget;
  readonly lineage: string;
  readonly revision: string;
}

export interface CollectInputSpec {
  readonly role: CollectRole;
  readonly lens?: ReviewLens;
  readonly order?: number;
  readonly operation: string;
  readonly arguments: ReadonlyArray<TransitionInput>;
}
