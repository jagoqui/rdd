import { classifyFinding } from '#review-capture/domain/finding-outcome/classify-finding/classify-finding.ts';
import { selectRefuterClaims } from '#review-capture/domain/finding-outcome/select-refuter-claims/select-refuter-claims.ts';
import type { LensPhaseOutcome } from '#review-capture/domain/reduction/reduction.model.ts';
import type { RefuterVerdict } from '#review-capture/domain/refuter/refuter.model.ts';
import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';

interface LensPhaseInput {
  readonly findings: ReadonlyArray<ReviewFinding>;
  readonly verdicts?: ReadonlyArray<RefuterVerdict> | undefined;
}

const isRefuted = (finding: ReviewFinding, verdicts: ReadonlyArray<RefuterVerdict>): boolean =>
  verdicts.find(({ findingId }) => findingId === finding.id)?.outcome === 'refuted';

export const reduceLensPhase = ({ findings, verdicts }: LensPhaseInput): LensPhaseOutcome => {
  if (findings.some((finding) => classifyFinding(finding) === 'inconclusive')) {
    return { kind: 'escalated', reason: 'inconclusive_finding' };
  }
  const claims = selectRefuterClaims(findings);
  if (claims.length === 0) {
    return { kind: 'approved' };
  }
  if (verdicts === undefined) {
    return { kind: 'refuter_required', claims };
  }
  const fixFindingIds = claims.filter((claim) => !isRefuted(claim, verdicts)).map(({ id }) => id);
  return fixFindingIds.length === 0 ? { kind: 'approved' } : { kind: 'correction_required', fixFindingIds };
};
