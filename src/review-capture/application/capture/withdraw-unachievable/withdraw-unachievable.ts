import type { CapturePorts, CommitResult } from '#review-capture/application/capture/capture.model.ts';
import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import type {
  WithdrawUnachievableOutcome,
  WithdrawUnachievableRequest,
} from '#review-capture/application/capture/withdraw-unachievable/withdraw-unachievable.model.ts';
import type { UnachievablePlan } from '#review-capture/domain/reduction/plan-unachievable/plan-unachievable.model.ts';
import { planUnachievable } from '#review-capture/domain/reduction/plan-unachievable/plan-unachievable.ts';

const outcomeOf = (result: CommitResult, plan: UnachievablePlan | undefined): WithdrawUnachievableOutcome => {
  if (result.kind === 'committed') {
    return { kind: 'withdrawn', removed: true, record: result.record };
  }
  if (plan?.kind === 'unchanged') {
    return { kind: 'withdrawn', removed: false };
  }
  return plan?.kind === 'refused' ? plan : result;
};

export const withdrawUnachievable = async (
  ports: Pick<CapturePorts, 'store'>,
  request: WithdrawUnachievableRequest,
): Promise<WithdrawUnachievableOutcome> => {
  const seen: { plan?: UnachievablePlan } = {};
  const result = await commitCapture(ports.store, request.lineage, (fresh) => {
    const plan = planUnachievable({ record: fresh, request, intent: { kind: 'withdraw' } });
    seen.plan = plan;
    return plan.kind === 'write'
      ? { kind: 'next', update: plan.update }
      : { kind: 'refused', reason: 'capture_conflict' };
  });
  return outcomeOf(result, seen.plan);
};
