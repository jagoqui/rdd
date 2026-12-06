export const REVIEW_STATE_SCHEMA = 'rdd.review-state/v2';
export const REVIEW_RECORD_SCHEMA = 'rdd.review-state-record/v2';
export const REVISION_HASH_DOMAIN = 'rdd.review-state/v2';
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
export const TARGET_KINDS = ['current-changes', 'base-diff'] as const;
export const REVIEW_TIERS = ['passive', 'medium', 'high'] as const;
export const REVIEW_LENSES = ['risk', 'resilience', 'readability', 'reliability'] as const;
export const CONSENT_CHANNELS = ['relay', 'none'] as const;
