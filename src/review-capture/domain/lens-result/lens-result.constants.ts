export const RESULT_HASH_DOMAIN = 'rdd.lens-result/v1';

export const WIRE_SEVERITIES = ['BLOCKER', 'CRITICAL', 'WARNING', 'SUGGESTION'] as const;
export const SEVERE_WIRE_SEVERITIES = ['BLOCKER', 'CRITICAL'] as const;

export const FINDING_ID_PATTERN = /^R[1-4]-[A-Za-z0-9][A-Za-z0-9._-]*$/;
export const FINDING_ID_PREFIXES = {
  risk: 'R1-',
  readability: 'R2-',
  reliability: 'R3-',
  resilience: 'R4-',
} as const;

export const LENS_ECHO_PREFIX = 'review-';
export const PLACEHOLDER_PATTERN = /^\s*(?:n\/a|na|none|todo|tbd|pass|passed|success|placeholder)\s*$/i;

export const INSPECTION_KEY = 'inspection';
export const FINDINGS_KEY = 'findings';
export const EVIDENCE_KEY = 'evidence';
export const LENS_KEY = 'lens';
export const STATUS_KEY = 'status';
export const PATHS_KEY = 'paths';
export const REASON_KEY = 'reason';
export const ID_KEY = 'id';
export const LOCATION_KEY = 'location';
export const SEVERITY_KEY = 'severity';
export const CLAIM_KEY = 'claim';
export const SUBJECT_HASH_KEY = 'subject_hash';
export const PROOF_REFS_KEY = 'proof_refs';
export const EVIDENCE_CLASS_KEY = 'evidence_class';
export const CAUSAL_DISPOSITION_KEY = 'causal_disposition';

export const RESULT_KEYS = [INSPECTION_KEY, FINDINGS_KEY, EVIDENCE_KEY, LENS_KEY, SUBJECT_HASH_KEY] as const;
export const INSPECTION_KEYS = [STATUS_KEY, PATHS_KEY, REASON_KEY] as const;
export const FINDING_KEYS = [
  ID_KEY,
  LOCATION_KEY,
  SEVERITY_KEY,
  CLAIM_KEY,
  PROOF_REFS_KEY,
  EVIDENCE_CLASS_KEY,
  CAUSAL_DISPOSITION_KEY,
] as const;

export const ASSIGNED_ID_WIDTH = 3;
export const MAX_LINE_NUMBER = Number.MAX_SAFE_INTEGER;
export const WINDOWS_DRIVE_PATTERN = /^[A-Za-z]:\//;
export const POSITIVE_INTEGER_PATTERN = /^[0-9]+$/;

export const UNAVAILABLE_INSPECTION_PHRASES = [
  'inspection blocked',
  'inspection was blocked',
  'access denied',
  'permission denied',
  'candidate unavailable',
  'candidate was unavailable',
  'immutable candidate unavailable',
  'could not inspect',
  'unable to inspect',
  'was not inspected',
  'not inspected',
  'could not be inspected',
  'cannot be inspected',
  'can not be inspected',
  'was not able to be inspected',
  'were not able to be inspected',
  'no candidate contents were available',
  'no candidate content was available',
  'read denied',
  'denied by filesystem',
  'cannot read diff',
  'cannot read manifest',
  'could not read the candidate',
  'unable to read the candidate',
] as const;

export const LOCATION_ERROR_REASONS = [
  'expected_path_and_line',
  'line_not_positive',
  'line_not_integer',
  'line_overflows_integer',
  'range_not_ascending',
  'path_not_relative',
  'path_not_canonical',
] as const;
