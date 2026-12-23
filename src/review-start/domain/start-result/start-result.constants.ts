export const STATUS_SCHEMA_ID = 'rdd.review-status/v1';
export const START_SCHEMA_ID = 'rdd.review-integration.start/v4';

export const START_OPERATION = 'review.start';
export const STATUS_OPERATION = 'review.status';
export const ACKNOWLEDGE_APPROVED_OPERATION = 'review.acknowledge-approved';

export const FRESH_TARGET_READY = 'fresh_target_ready';
export const REVIEW_STATUS_REQUIRED = 'review_status_required';
export const APPROVED_ACKNOWLEDGEMENT_REQUIRED = 'approved_acknowledgement_required';

export const EXECUTE_REASON_CODES = [
  FRESH_TARGET_READY,
  REVIEW_STATUS_REQUIRED,
  APPROVED_ACKNOWLEDGEMENT_REQUIRED,
] as const;

export const STOP_REASON_CODES = [
  'rdd_disabled',
  'target_already_acknowledged',
  'acknowledged_predecessor_passive_delta',
  'acknowledged_boundary_reaches_head',
  'transaction_already_bound',
  'lineage_unknown',
  'revision_stale',
  'target_mismatch',
  'reviewer_backend_unavailable',
  'mirror_stale',
  'lens_context_budget_exceeded',
  'correction_context_budget_exceeded',
  'correction_request_unavailable',
  'corrected_candidate_unavailable',
  'unachievable_lens_slot',
  'captured_artifacts_unverifiable',
  'native_stop_required',
  'manual_intervention_required',
] as const;

export const REFUSAL_REASON_CODES = [
  'escalation_unpaired',
  'escalation_item_invalid',
  'escalation_reason_invalid',
  'base_ref_unresolvable',
  'worktree_dirty_without_committed_only',
  'untracked_inventory_undeclared',
  'stale_untracked_inventory',
  'intended_untracked_ineligible',
  'untracked_scope_undiscoverable',
  'no_pending_changes',
  'lens_selection_unpaired',
  'lens_focus_conflict',
  'lens_unknown',
  'lens_repeated',
  'lens_reason_invalid',
  'lenses_on_passive',
  'focus_unknown',
  'stale_target_identity',
  'target_evidence_invalid',
] as const;

export const REVIEW_LENS_PREFIX = 'review-';

export const LINEAGE_WIRE_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
export const MAX_LINEAGE_WIRE_LENGTH = 128;
