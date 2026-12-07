import type { LensFinding } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { SEVERITY_BY_WIRE } from '#review-capture/domain/review-finding/review-finding.constants.ts';
import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';

export const toReviewFinding = (finding: LensFinding): ReviewFinding => ({
  id: finding.id,
  severity: SEVERITY_BY_WIRE[finding.severity],
  location: { path: finding.location.path, line: finding.location.startLine },
  claim: finding.claim,
  ...(finding.evidenceClass === undefined ? {} : { evidenceClass: finding.evidenceClass }),
  ...(finding.causalDisposition === undefined ? {} : { causalDisposition: finding.causalDisposition }),
});
