import {
  CAUSAL_DISPOSITION_KEY,
  EVIDENCE_CLASS_KEY,
  PROOF_REFS_KEY,
  SUBJECT_HASH_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import type { LensFinding, LensResult } from '#review-capture/domain/lens-result/lens-result.model.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

const formatLocation = ({ path, startLine, endLine }: LensFinding['location']): string =>
  startLine === endLine ? `${path}:${startLine}` : `${path}:${startLine}-${endLine}`;

const toFindingWire = (finding: LensFinding): Record<string, unknown> => ({
  id: finding.id,
  location: formatLocation(finding.location),
  severity: finding.severity,
  claim: finding.claim,
  [PROOF_REFS_KEY]: finding.proofRefs,
  ...(finding.evidenceClass === undefined ? {} : { [EVIDENCE_CLASS_KEY]: finding.evidenceClass }),
  ...(finding.causalDisposition === undefined ? {} : { [CAUSAL_DISPOSITION_KEY]: finding.causalDisposition }),
});

export const toLensResultWire = (
  result: LensResult,
  lens: ReviewLens,
  subjectHash: string,
): Record<string, unknown> => ({
  [SUBJECT_HASH_KEY]: subjectHash,
  lens,
  inspection: { status: result.inspection.status, paths: result.inspection.paths.toSorted() },
  findings: result.findings.map((finding) => toFindingWire(finding)),
  evidence: result.evidence,
});
