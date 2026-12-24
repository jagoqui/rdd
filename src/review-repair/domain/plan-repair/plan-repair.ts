import { createHash } from 'node:crypto';

import {
  INVENTORY_DOMAIN,
  PLAN_DOMAIN,
  REPAIR_CLASS,
} from '#review-repair/domain/plan-repair/plan-repair.constants.ts';
import type { RepairJudgement, RetainedVerdict } from '#review-repair/domain/plan-repair/plan-repair.model.ts';
import type {
  InventoryRecord,
  RepairableState,
} from '#review-repair/domain/repairable-state/repairable-state.model.ts';

export const sha256Identity = (text: string): string => `sha256:${createHash('sha256').update(text).digest('hex')}`;

// Binds a plan to the whole store, not just its lineage: any record that moved makes the digest stale.
export const inventoryRevision = (records: ReadonlyArray<InventoryRecord>): string =>
  sha256Identity(
    [INVENTORY_DOMAIN, ...records.map(({ lineage, revision }) => `${lineage}=${revision}`).toSorted()].join('\n'),
  );

// The one class ported before `recover` exists: a lineage that escalated because its targeted validator returned
// `failed` on a consumed correction. Escalating over budget holds no validator verdict, so it is not this class.
const rejectedVerdict = ({ status, capture }: RepairableState): RetainedVerdict | undefined => {
  if (status !== 'escalated' || capture?.correction?.snapshot === undefined) {
    return undefined;
  }
  const validator = capture.admittedRoles.filter(({ role }) => role === 'validator').at(-1);
  if (validator === undefined || validator.value.outcome !== 'failed') {
    return undefined;
  }
  const { order, subjectHash, artifactDigest, resultHash } = validator;
  return { order, subjectHash, artifactDigest, resultHash };
};

export const planRepair = (
  repository: string,
  records: ReadonlyArray<InventoryRecord>,
  lineage: string,
): RepairJudgement => {
  const record = records.find((candidate) => candidate.lineage === lineage);
  if (record === undefined) {
    return { kind: 'refused', reason: 'authority_absent' };
  }
  const verdict = rejectedVerdict(record.state);
  if (verdict === undefined) {
    return { kind: 'refused', reason: 'lineage_not_repairable' };
  }
  const revision = inventoryRevision(records);
  const digest = sha256Identity(
    [
      PLAN_DOMAIN,
      `repository=${repository}`,
      `class=${REPAIR_CLASS}`,
      `inventory_revision=${revision}`,
      `lineage=${lineage}`,
      `expected_revision=${record.revision}`,
    ].join('\n'),
  );
  return {
    kind: 'planned',
    plan: { repository, lineage, expectedRevision: record.revision, inventoryRevision: revision, digest, verdict },
  };
};
