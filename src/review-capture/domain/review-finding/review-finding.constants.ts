export const FINDING_SEVERITIES = ['blocker', 'critical', 'major', 'minor', 'info'] as const;
export const CAUSAL_DISPOSITIONS = [
  'introduced',
  'worsened',
  'behavior-activated',
  'pre-existing',
  'base-only',
  'unknown',
] as const;
export const INSPECTION_STATUSES = [
  'completed',
  'incomplete',
  'ambiguous',
  'out_of_scope',
  'binding_mismatch',
] as const;
export const EVIDENCE_CLASSES = ['deterministic', 'inferential', 'insufficient'] as const;
export const CANDIDATE_CAUSAL_DISPOSITIONS = ['introduced', 'worsened', 'behavior-activated'] as const;
export const SEVERE_SEVERITIES = ['blocker', 'critical'] as const;
export const FOLLOW_UP_DISPOSITIONS = ['pre-existing', 'base-only'] as const;
export const SEVERITY_BY_WIRE = {
  BLOCKER: 'blocker',
  CRITICAL: 'critical',
  WARNING: 'major',
  SUGGESTION: 'minor',
} as const;
