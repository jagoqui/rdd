export const REFUTER_REQUEST_SCHEMA = 'rdd.review-refuter-request/v1';
export const REFUTER_RESULT_HASH_DOMAIN = 'rdd.review-refuter-result/v1';

export const REFUTER_OUTCOMES = ['corroborated', 'refuted', 'inconclusive'] as const;

export const PROBE_UNAVAILABLE_NOTE = 'probe unavailable on llm-api';

export const SCHEMA_KEY = 'schema';
export const REQUEST_HASH_KEY = 'request_hash';
export const AUTHORITY_REVISION_KEY = 'authority_revision';
export const CLAIMS_KEY = 'claims';
export const FINDING_ID_KEY = 'finding_id';
export const PROOF_KEY = 'proof';
export const CLAIM_KEY = 'claim';
export const REFUTER_REQUEST_HASH_KEY = 'refuter_request_hash';
export const RESULTS_KEY = 'results';
export const OUTCOME_KEY = 'outcome';
export const PROOF_REFS_KEY = 'proof_refs';

export const REFUTER_RESULT_KEYS = [REFUTER_REQUEST_HASH_KEY, RESULTS_KEY];
export const REFUTER_VERDICT_KEYS = [FINDING_ID_KEY, OUTCOME_KEY, PROOF_REFS_KEY];

export const ADMITTED_RESULTS_KEY = 'results';
