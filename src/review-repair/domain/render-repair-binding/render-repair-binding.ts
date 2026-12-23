import { timingSafeEqual } from 'node:crypto';

import { REPAIR_CLASS } from '#review-repair/domain/plan-repair/plan-repair.constants.ts';
import type { RepairPlan } from '#review-repair/domain/plan-repair/plan-repair.model.ts';
import { REPAIR_AUTHORIZATION_SCHEMA } from '#review-repair/domain/render-repair-binding/render-repair-binding.constants.ts';

interface RepairSigner {
  readonly actor: string;
  readonly reason: string;
}

// Eight LF-separated lines with no trailing newline: the maintainer signs the plan, the actor and the reason.
export const renderRepairBinding = (plan: RepairPlan, { actor, reason }: RepairSigner): string =>
  [
    REPAIR_AUTHORIZATION_SCHEMA,
    `repository=${plan.repository}`,
    `class=${REPAIR_CLASS}`,
    `plan_digest=${plan.digest}`,
    `inventory_revision=${plan.inventoryRevision}`,
    `lineage=${plan.lineage}`,
    `actor=${actor}`,
    `reason=${reason}`,
  ].join('\n');

// The length is public; only the same-length content comparison must not exit early.
export const sameAuthorization = (expected: string, given: string): boolean => {
  const left = Buffer.from(expected);
  const right = Buffer.from(given);
  return left.length === right.length && timingSafeEqual(left, right);
};
