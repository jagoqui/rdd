export const MAX_COMMIT_ATTEMPTS = 5;

export const CAPTURE_REFUSALS = [
  'record_missing',
  'capture_binding_mismatch',
  'slot_unavailable',
  'reviewer_unavailable',
  'lens_context_budget_exceeded',
  'candidate_unreadable',
  'capture_conflict',
] as const;
