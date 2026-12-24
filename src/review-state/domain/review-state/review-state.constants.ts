export const REVIEW_STATE_SCHEMA = 'rdd.review-state/v2';
export const REVIEW_RECORD_SCHEMA = 'rdd.review-state-record/v2';
export const REVISION_HASH_DOMAIN = 'rdd.review-state/v2';
export const CAPTURE_PHASE_HASH_DOMAIN = 'rdd.review-capture-phase/v1';
export const MAX_RECORD_BYTES = 32 * 1024 * 1024;
export const REVIEW_STATUSES = [
  'reviewing',
  'correction_required',
  'validating',
  'escalated',
  'approved',
  'invalidated',
] as const;
export const ACTIVE_STATUSES = ['reviewing', 'correction_required', 'validating'] as const;
export const TARGET_KINDS = ['current-changes', 'base-diff', 'fix-diff', 'base-workspace-overlay'] as const;
export const REVIEW_TIERS = ['passive', 'medium', 'high'] as const;
export const REVIEW_LENSES = ['risk', 'resilience', 'readability', 'reliability'] as const;
export const CONSENT_CHANNELS = ['relay', 'elicitation', 'none'] as const;
export const CAPTURE_ROLES = ['lens', 'refuter', 'validator'] as const;
export const RECOVERY_DISPOSITIONS = ['scope_changed', 'invalidated', 'escalated'] as const;
export const LEGAL_TRANSITIONS = [
  { from: 'reviewing', to: ['reviewing', 'correction_required', 'escalated', 'approved', 'invalidated'] },
  {
    from: 'correction_required',
    to: ['correction_required', 'reviewing', 'validating', 'escalated', 'approved', 'invalidated'],
  },
  { from: 'validating', to: ['validating', 'reviewing', 'approved', 'escalated', 'invalidated'] },
  { from: 'escalated', to: ['escalated', 'invalidated'] },
  { from: 'approved', to: ['approved', 'invalidated'] },
  { from: 'invalidated', to: ['invalidated'] },
] as const;
