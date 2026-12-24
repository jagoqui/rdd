import { REPAIR_CLASS } from '#review-repair/domain/plan-repair/plan-repair.constants.ts';
import type { RepairPlan, RetainedVerdict } from '#review-repair/domain/plan-repair/plan-repair.model.ts';
import { renderRepairBinding } from '#review-repair/domain/render-repair-binding/render-repair-binding.ts';
import {
  REPAIR_OPERATION_ID,
  REPAIRED_SCHEMA_ID,
} from '#review-repair/domain/repaired-wire/repaired-wire.constants.ts';
import type { RepairedWire, RetainedVerdictWire } from '#review-repair/domain/repaired-wire/repaired-wire.model.ts';

const toVerdictWire = ({ order, subjectHash, artifactDigest, resultHash }: RetainedVerdict): RetainedVerdictWire => ({
  order,
  subject_hash: subjectHash,
  artifact_digest: artifactDigest,
  result_hash: resultHash,
});

// The actor and the reason are the maintainer's to choose, so the preview shows them as placeholders to fill in.
export const toPreflightWire = (plan: RepairPlan): RepairedWire => ({
  schema: REPAIRED_SCHEMA_ID,
  operation: REPAIR_OPERATION_ID,
  mode: 'preflight',
  plan: {
    anomaly_class: REPAIR_CLASS,
    lineage_id: plan.lineage,
    repository: plan.repository,
    plan_digest: plan.digest,
    authority_inventory_revision: plan.inventoryRevision,
    authorization_template: renderRepairBinding(plan, { actor: '<actor>', reason: '<reason>' }),
    retained_verdict: toVerdictWire(plan.verdict),
  },
});

export const toRepairedWire = (
  plan: Pick<RepairPlan, 'lineage' | 'digest' | 'inventoryRevision' | 'verdict'>,
  proof: { readonly authorizationSha256: string; readonly quarantinePath: string },
  replayed: boolean,
): RepairedWire => ({
  schema: REPAIRED_SCHEMA_ID,
  operation: REPAIR_OPERATION_ID,
  mode: 'execute',
  record: {
    status: 'committed',
    lineage_id: plan.lineage,
    anomaly_class: REPAIR_CLASS,
    plan_digest: plan.digest,
    authority_inventory_revision: plan.inventoryRevision,
    authorization_sha256: proof.authorizationSha256,
    quarantine_path: proof.quarantinePath,
    retained_verdict: toVerdictWire(plan.verdict),
    replayed,
  },
});
