import type { CaptureRecordStore } from '#review-capture/application/ports/capture-record-store.port.ts';
import { planCollect } from '#review-capture/domain/collect-plan/plan-collect/plan-collect.ts';
import type { CollectPlanner } from '#review-start/application/ports/collect-planner.port.ts';

export const createCollectPlanner = (store: CaptureRecordStore): CollectPlanner => ({
  plan: async (lineage) => {
    const record = await store.read(lineage);
    const plan = record === undefined ? undefined : planCollect(record);
    if (plan === undefined) {
      return undefined;
    }
    return plan.kind === 'collect'
      ? { kind: 'collect', reason: plan.reason, revision: plan.phaseRevision, inputs: plan.inputs }
      : { kind: 'stop', reason: plan.reason, revision: plan.phaseRevision };
  },
});
