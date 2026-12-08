import type { CollectPlanView } from '#review-start/application/ports/collect-planner.port.ts';
import { buildCollectTransition } from '#review-start/domain/start-result/collect-transition/build-collect-transition.ts';
import type { StartRecord } from '#review-start/domain/start-result/start-record.model.ts';
import type { StatusWire } from '#review-start/domain/start-result/start-result.model.ts';
import { toStatusStopWire } from '#review-start/domain/start-result/to-status-wire/to-status-wire.ts';

export const routeCollectPlan = ({ state }: StartRecord, plan: CollectPlanView): StatusWire => {
  const binding = { target: state.target, lineage: state.lineage, revision: plan.revision };
  return plan.kind === 'collect'
    ? buildCollectTransition(plan.reason, binding, plan.inputs)
    : toStatusStopWire(plan.reason, binding);
};
