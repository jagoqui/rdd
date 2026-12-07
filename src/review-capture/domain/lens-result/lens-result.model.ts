import type { Rejection } from '#review-capture/domain/admission/admission.model.ts';
import type {
  LOCATION_ERROR_REASONS,
  WIRE_SEVERITIES,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import type {
  CausalDisposition,
  EvidenceClass,
  Inspection,
} from '#review-capture/domain/review-finding/review-finding.model.ts';

export type WireSeverity = (typeof WIRE_SEVERITIES)[number];
export type LocationErrorReason = (typeof LOCATION_ERROR_REASONS)[number];

export interface FindingSpan {
  readonly path: string;
  readonly startLine: number;
  readonly endLine: number;
}

export interface LensFinding {
  readonly id: string;
  readonly severity: WireSeverity;
  readonly location: FindingSpan;
  readonly claim: string;
  readonly proofRefs: ReadonlyArray<string>;
  readonly evidenceClass?: EvidenceClass;
  readonly causalDisposition?: CausalDisposition;
}

export interface LensResult {
  readonly subjectHash?: string;
  readonly lens?: string;
  readonly inspection: Inspection;
  readonly findings: ReadonlyArray<LensFinding>;
  readonly evidence: ReadonlyArray<string>;
}

export type Parsed<Value> = { readonly kind: 'parsed'; readonly value: Value } | Rejection;

export type LocationOutcome =
  | { readonly kind: 'parsed'; readonly span: FindingSpan }
  | { readonly kind: 'invalid'; readonly reason: LocationErrorReason };

export type ExtractOutcome =
  | { readonly kind: 'extracted'; readonly json: string; readonly value: Record<string, unknown> }
  | Rejection;

export interface JsonCandidate {
  readonly start: number;
  readonly end: number;
  readonly value: Record<string, unknown>;
}

export interface JsonCensus {
  objectsOpened: number;
  objectsClosed: number;
  arraysOpened: number;
  arraysClosed: number;
  lastStructuralEnd: number;
}

export interface JsonScan {
  readonly candidates: ReadonlyArray<JsonCandidate>;
  readonly depth: number;
  readonly openStart: number;
  readonly census: JsonCensus;
}
