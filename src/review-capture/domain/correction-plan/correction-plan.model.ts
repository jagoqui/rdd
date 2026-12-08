import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import type {
  CausalDisposition,
  FindingLocation,
  FindingSeverity,
} from '#review-capture/domain/review-finding/review-finding.model.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

export interface FixFinding {
  readonly id: string;
  readonly lens: ReviewLens;
  readonly severity: FindingSeverity;
  readonly location: FindingLocation;
  readonly claim: string;
  readonly proofRefs: ReadonlyArray<string>;
  readonly evidence: string;
  readonly evidenceClass: string;
  readonly causalDisposition: CausalDisposition;
}

export interface CorrectionPlanRequest {
  readonly schema: string;
  readonly requestHash: string;
  readonly lineage: string;
  readonly revision: string;
  readonly targetIdentity: string;
  readonly budget: number;
  readonly fixFindingIds: ReadonlyArray<string>;
  readonly findings: ReadonlyArray<FixFinding>;
}

export interface BuildCorrectionPlanRequestInput {
  readonly lineage: string;
  readonly revision: string;
  readonly target: CandidateTarget;
  readonly budget: number;
  readonly findings: ReadonlyArray<FixFinding>;
}

export type CorrectionPlanRejection = 'budget_invalid' | 'no_findings' | 'duplicate_finding' | 'non_actionable_finding';

export type BuildCorrectionPlanRequestResult =
  | { readonly kind: 'built'; readonly request: CorrectionPlanRequest }
  | { readonly kind: 'rejected'; readonly reason: CorrectionPlanRejection };

export interface AdmitCorrectionLinesInput {
  readonly proposedLines: number;
  readonly remaining: number;
}

export type CorrectionLinesDecision =
  | { readonly kind: 'admitted'; readonly lines: number }
  | { readonly kind: 'rejected'; readonly reason: 'not_integer' | 'not_positive' | 'over_remaining' };
