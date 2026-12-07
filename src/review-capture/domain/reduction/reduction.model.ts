import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';

export type LensPhaseOutcome =
  | { readonly kind: 'approved' }
  | { readonly kind: 'escalated'; readonly reason: 'inconclusive_finding' }
  | { readonly kind: 'refuter_required'; readonly claims: ReadonlyArray<ReviewFinding> }
  | { readonly kind: 'correction_required'; readonly fixFindingIds: ReadonlyArray<string> };
