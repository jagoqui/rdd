import type { CapturePorts, CommitResult } from '#review-capture/application/capture/capture.model.ts';
import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import type {
  DeclareUnachievableOutcome,
  DeclareUnachievableRequest,
} from '#review-capture/application/capture/declare-unachievable/declare-unachievable.model.ts';
import type { UnachievablePlan } from '#review-capture/domain/reduction/plan-unachievable/plan-unachievable.model.ts';
import { planUnachievable } from '#review-capture/domain/reduction/plan-unachievable/plan-unachievable.ts';

const outcomeOf = (result: CommitResult, plan: UnachievablePlan | undefined): DeclareUnachievableOutcome => {
  if (result.kind === 'committed') {
    return { kind: 'declared', record: result.record };
  }
  if (plan?.kind === 'unchanged') {
    return plan;
  }
  return plan?.kind === 'refused' ? plan : result;
};

export const declareUnachievable = async (
  ports: Pick<CapturePorts, 'store'>,
  request: DeclareUnachievableRequest,
): Promise<DeclareUnachievableOutcome> => {
  const { reason, detail } = request;
  const intent = { kind: 'declare' as const, reason, ...(detail === undefined ? {} : { detail }) };
  const seen: { plan?: UnachievablePlan } = {};
  const result = await commitCapture(ports.store, request.lineage, (fresh) => {
    const plan = planUnachievable({ record: fresh, request, intent });
    seen.plan = plan;
    return plan.kind === 'write'
      ? { kind: 'next', update: plan.update }
      : { kind: 'refused', reason: 'capture_conflict' };
  });
  return outcomeOf(result, seen.plan);
};
