export const VALIDATOR_REQUEST_SCHEMA = 'rdd.review-validator-request/v1';
export const VALIDATOR_RESULT_HASH_DOMAIN = 'rdd.review-validator-result/v1';
export const POLICY_MARKER = 'RDD_REVIEW_POLICY';
export const REGRESSION_LOCATION_PATTERN = /^.+:[1-9][0-9]*(?:-[1-9][0-9]*)?$/u;

export const INSPECTION_STATUS_COMPLETED = 'completed';
export const INSPECTION_STATUS_UNAVAILABLE = 'unavailable';

export const VALIDATION_REQUEST_KEY = 'validation_request';
export const SCHEMA_KEY = 'schema';
export const REQUEST_HASH_KEY = 'request_hash';
export const FIX_FINDING_IDS_KEY = 'fix_finding_ids';
export const FIX_FINDINGS_KEY = 'fix_findings';
export const CORRECTION_PATHS_KEY = 'correction_paths';
export const CORRECTION_TARGET_IDENTITY_KEY = 'correction_target_identity';

export const TARGETED_VALIDATION_REQUEST_HASH_KEY = 'targeted_validation_request_hash';
export const ORIGINAL_CRITERIA_KEY = 'original_criteria';
export const CORRECTION_REGRESSION_KEY = 'correction_regression';
export const FOLLOW_UPS_KEY = 'follow_ups';
export const PASSED_KEY = 'passed';
export const EVIDENCE_KEY = 'evidence';
export const REGRESSIONS_KEY = 'regressions';
export const INSPECTION_KEY = 'inspection';
export const STATUS_KEY = 'status';
export const REASON_KEY = 'reason';
export const ID_KEY = 'id';
export const LOCATION_KEY = 'location';
export const CLAIM_KEY = 'claim';
export const PROOF_REFS_KEY = 'proof_refs';
export const OBSERVATION_KEY = 'observation';

export const KNOWN_RESULT_KEYS = [
  TARGETED_VALIDATION_REQUEST_HASH_KEY,
  CORRECTION_TARGET_IDENTITY_KEY,
  ORIGINAL_CRITERIA_KEY,
  CORRECTION_REGRESSION_KEY,
  FOLLOW_UPS_KEY,
];
export const CHECK_KEYS = [PASSED_KEY, EVIDENCE_KEY, REGRESSIONS_KEY, INSPECTION_KEY];
export const INSPECTION_KEYS = [STATUS_KEY, REASON_KEY];
export const REGRESSION_KEYS = [ID_KEY, LOCATION_KEY, CLAIM_KEY, PROOF_REFS_KEY];
export const FOLLOW_UP_KEYS = [OBSERVATION_KEY, PROOF_REFS_KEY];
