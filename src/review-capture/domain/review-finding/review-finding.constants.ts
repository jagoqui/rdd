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
