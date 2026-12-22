import type { ReviewedTarget } from '#review-start/domain/start-result/start-record.model.ts';
import type { StartTargetWire, TargetWire } from '#review-start/domain/start-result/start-result.model.ts';

export const toTargetWire = ({ kind, identity, baseRef, projection }: ReviewedTarget): TargetWire => ({
  kind,
  identity,
  ...(baseRef === undefined ? {} : { base_ref: baseRef }),
  ...(projection === undefined ? {} : { projection }),
});

export const toStartTargetWire = (target: ReviewedTarget): StartTargetWire => ({
  ...toTargetWire(target),
  base_tree: target.baseTree,
  candidate_tree: target.candidateTree,
});
