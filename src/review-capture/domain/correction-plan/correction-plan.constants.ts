export const CORRECTION_PLAN_REQUEST_SCHEMA = 'rdd.review-correction-plan-request/v1';

export const MAX_CORRECTION_BUDGET = 200;

export const ACTIONABLE_DISPOSITIONS = ['introduced', 'behavior-activated', 'worsened'] as const;
export const PLAN_EVIDENCE_CLASSES = ['deterministic', 'inferential', 'insufficient'] as const;

export const SCHEMA_KEY = 'schema';
export const REQUEST_HASH_KEY = 'request_hash';
export const EXPECTED_REVISION_KEY = 'expected_revision';
export const CORRECTION_BUDGET_KEY = 'correction_budget';
export const FIX_FINDING_IDS_KEY = 'fix_finding_ids';
export const FINDINGS_KEY = 'findings';
export const ID_KEY = 'id';
export const LENS_KEY = 'lens';
export const LOCATION_KEY = 'location';
export const SEVERITY_KEY = 'severity';
export const CLAIM_KEY = 'claim';
export const PROOF_REFS_KEY = 'proof_refs';
export const EVIDENCE_KEY = 'evidence';
export const EVIDENCE_CLASS_KEY = 'evidence_class';
export const CAUSAL_DISPOSITION_KEY = 'causal_disposition';
