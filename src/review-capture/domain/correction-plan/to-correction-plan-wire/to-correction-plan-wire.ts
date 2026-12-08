import {
  CORRECTION_BUDGET_KEY,
  EXPECTED_REVISION_KEY,
  FINDINGS_KEY,
  FIX_FINDING_IDS_KEY,
  REQUEST_HASH_KEY,
  SCHEMA_KEY,
} from '#review-capture/domain/correction-plan/correction-plan.constants.ts';
import type { CorrectionPlanRequest } from '#review-capture/domain/correction-plan/correction-plan.model.ts';
import { toFixFindingWire } from '#review-capture/domain/correction-plan/to-fix-finding-wire/to-fix-finding-wire.ts';
import { LINEAGE_ID_KEY, TARGET_IDENTITY_KEY } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

export const toCorrectionPlanWire = (request: CorrectionPlanRequest): Record<string, unknown> => ({
  [SCHEMA_KEY]: request.schema,
  [REQUEST_HASH_KEY]: request.requestHash,
  [LINEAGE_ID_KEY]: request.lineage,
  [EXPECTED_REVISION_KEY]: request.revision,
  [TARGET_IDENTITY_KEY]: request.targetIdentity,
  [CORRECTION_BUDGET_KEY]: request.budget,
  [FIX_FINDING_IDS_KEY]: request.fixFindingIds,
  [FINDINGS_KEY]: request.findings.map((finding) => toFixFindingWire(finding)),
});
