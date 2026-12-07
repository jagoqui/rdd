import {
  CAUSAL_DISPOSITION_KEY,
  CLAIM_KEY,
  EVIDENCE_CLASS_KEY,
  EVIDENCE_KEY,
  ID_KEY,
  LENS_KEY,
  LOCATION_KEY,
  PROOF_REFS_KEY,
  SEVERITY_KEY,
} from '#review-capture/domain/correction-plan/correction-plan.constants.ts';
import type { FixFinding } from '#review-capture/domain/correction-plan/correction-plan.model.ts';

export const toFixFindingWire = (finding: FixFinding): Record<string, unknown> => ({
  [ID_KEY]: finding.id,
  [LENS_KEY]: finding.lens,
  [LOCATION_KEY]:
    finding.location.line === undefined ? finding.location.path : `${finding.location.path}:${finding.location.line}`,
  [SEVERITY_KEY]: finding.severity,
  [CLAIM_KEY]: finding.claim,
  [PROOF_REFS_KEY]: finding.proofRefs,
  [EVIDENCE_KEY]: finding.evidence,
  [EVIDENCE_CLASS_KEY]: finding.evidenceClass,
  [CAUSAL_DISPOSITION_KEY]: finding.causalDisposition,
});
