import {
  CORRECTION_PLAN_REQUEST_SCHEMA,
  MAX_CORRECTION_BUDGET,
} from '#review-capture/domain/correction-plan/correction-plan.constants.ts';
import type {
  BuildCorrectionPlanRequestInput,
  BuildCorrectionPlanRequestResult,
  FixFinding,
} from '#review-capture/domain/correction-plan/correction-plan.model.ts';
import { isActionableFinding } from '#review-capture/domain/correction-plan/is-actionable-finding/is-actionable-finding.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';

const isFrozenBudget = (budget: number): boolean =>
  Number.isInteger(budget) && budget > 0 && budget <= MAX_CORRECTION_BUDGET;

const byId = (left: FixFinding, right: FixFinding): number => (left.id < right.id ? -1 : 1);

export const buildCorrectionPlanRequest = ({
  lineage,
  revision,
  target,
  budget,
  findings,
}: BuildCorrectionPlanRequestInput): BuildCorrectionPlanRequestResult => {
  if (!isFrozenBudget(budget)) {
    return { kind: 'rejected', reason: 'budget_invalid' };
  }
  if (findings.length === 0) {
    return { kind: 'rejected', reason: 'no_findings' };
  }
  const sorted = [...findings].sort(byId);
  const fixFindingIds = sorted.map(({ id }) => id);
  if (new Set(fixFindingIds).size !== fixFindingIds.length) {
    return { kind: 'rejected', reason: 'duplicate_finding' };
  }
  if (!sorted.every((finding) => isActionableFinding(finding))) {
    return { kind: 'rejected', reason: 'non_actionable_finding' };
  }
  const preimage = {
    schema: CORRECTION_PLAN_REQUEST_SCHEMA,
    lineage,
    revision,
    targetIdentity: target.identity,
    budget,
    fixFindingIds,
    findings: sorted,
  };
  return {
    kind: 'built',
    request: { ...preimage, requestHash: hashRoleRequest(CORRECTION_PLAN_REQUEST_SCHEMA, preimage) },
  };
};
