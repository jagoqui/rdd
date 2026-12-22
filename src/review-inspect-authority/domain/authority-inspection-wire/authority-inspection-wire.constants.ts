export const AUTHORITY_INSPECTION_SCHEMA_ID = 'rdd.review-authority-inspection/v1';

export const INSPECT_AUTHORITY_OPERATION_ID = 'review/inspect-authority';

export const ENTRY_PROBLEMS = {
  missing: 'missing_compact_state',
  unreadable: 'unreadable_compact_state',
  malformed: 'malformed_compact_state',
  foreign: 'unexpected_authority_root_entry',
} as const;
