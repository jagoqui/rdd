import {
  ACTIONABLE_DISPOSITIONS,
  PLAN_EVIDENCE_CLASSES,
} from '#review-capture/domain/correction-plan/correction-plan.constants.ts';
import type { FixFinding } from '#review-capture/domain/correction-plan/correction-plan.model.ts';
import { isConcreteEvidence } from '#review-capture/domain/role-prompt/is-concrete-evidence/is-concrete-evidence.ts';

export const isActionableFinding = ({
  id,
  location,
  claim,
  proofRefs,
  evidence,
  evidenceClass,
  causalDisposition,
}: FixFinding): boolean =>
  id.trim() !== '' &&
  location.path !== '' &&
  claim.trim() !== '' &&
  proofRefs.length > 0 &&
  proofRefs.every((ref) => isConcreteEvidence(ref)) &&
  isConcreteEvidence(evidence) &&
  PLAN_EVIDENCE_CLASSES.some((candidate) => candidate === evidenceClass) &&
  ACTIONABLE_DISPOSITIONS.some((candidate) => candidate === causalDisposition);
