import { classifyFinding } from '#review-capture/domain/finding-outcome/classify-finding/classify-finding.ts';
import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';

export const selectRefuterClaims = (findings: ReadonlyArray<ReviewFinding>): ReadonlyArray<ReviewFinding> =>
  findings
    .filter((finding) => {
      const outcome = classifyFinding(finding);
      return outcome === 'corroborated' || outcome === 'needs_refutation';
    })
    .toSorted((left, right) => (left.id < right.id ? -1 : 1));
