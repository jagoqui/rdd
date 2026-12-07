import { parseLensResult } from '#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts';
import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';
import { toReviewFinding } from '#review-capture/domain/review-finding/to-review-finding/to-review-finding.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

export const readAdmittedFindings = (
  value: Record<string, unknown>,
  lens: ReviewLens,
): ReadonlyArray<ReviewFinding> | undefined => {
  const parsed = parseLensResult(value, lens);
  if (parsed.kind === 'rejected' || parsed.value.inspection.status !== 'completed') {
    return undefined;
  }
  return parsed.value.findings.map((finding) => toReviewFinding(finding));
};
