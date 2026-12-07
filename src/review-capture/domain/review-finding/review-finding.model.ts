import type {
  CAUSAL_DISPOSITIONS,
  EVIDENCE_CLASSES,
  FINDING_SEVERITIES,
  INSPECTION_STATUSES,
} from '#review-capture/domain/review-finding/review-finding.constants.ts';

export type FindingSeverity = (typeof FINDING_SEVERITIES)[number];
export type CausalDisposition = (typeof CAUSAL_DISPOSITIONS)[number];
export type InspectionStatus = (typeof INSPECTION_STATUSES)[number];

export interface FindingLocation {
  readonly path: string;
  readonly line?: number;
}

export interface ReviewFinding {
  readonly id: string;
  readonly severity: FindingSeverity;
  readonly location: FindingLocation;
  readonly claim: string;
  readonly evidenceClass?: string;
  readonly causalDisposition?: CausalDisposition;
}

export interface Inspection {
  readonly status: InspectionStatus;
  readonly paths: ReadonlyArray<string>;
  readonly reason?: string;
}

export type EvidenceClass = (typeof EVIDENCE_CLASSES)[number];
