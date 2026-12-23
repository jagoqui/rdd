// What survives of the rejected verdict: hashes only, never the admitted payload.
export interface RetainedVerdict {
  readonly order: number;
  readonly subjectHash: string;
  readonly artifactDigest: string;
  readonly resultHash: string;
}

export interface RepairPlan {
  readonly repository: string;
  readonly lineage: string;
  readonly expectedRevision: string;
  readonly inventoryRevision: string;
  readonly digest: string;
  readonly verdict: RetainedVerdict;
}

export type RepairJudgement =
  | { readonly kind: 'planned'; readonly plan: RepairPlan }
  | { readonly kind: 'refused'; readonly reason: 'authority_absent' | 'lineage_not_repairable' };
