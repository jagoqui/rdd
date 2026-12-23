import type {
  FailureCode,
  FailureContinuation,
  FailureEntry,
} from '#review-command/domain/failure-envelope/failure-envelope.model.ts';
import {
  MAINTENANCE_REASONS,
  MAINTENANCE_REFUSALS,
  REJECTED,
  STOPPED,
} from '#review-command/domain/failure-envelope/failure-templates.constants.ts';

export const FAILURE_SCHEMA_ID = 'rdd.review-integration.failure/v2';

export const FAILURE_CONTRACT_ID = 'rdd.review-integration/v2';

export const SAFE_DETAIL = /^[A-Za-z0-9._-]{1,64}$/u;

export const CANONICAL_LINEAGE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export const MAX_LINEAGE_LENGTH = 128;

const NEEDS_MAINTAINER = {
  phase: 'reconciliation',
  mutation_outcome: 'unknown',
  authority_applicability: 'corrupted',
  retry_safe: false,
  replayability: 'manual_action_required',
  next_action: 'explicit-maintainer-action',
} as const;

const STATUS_REQUIRED = {
  phase: 'native_running',
  mutation_outcome: 'not_started',
  authority_applicability: 'current_target',
  retry_safe: false,
  replayability: 'status_required',
  next_action: 'review.status',
} as const;

const NEEDS_STATUS = { ...REJECTED, replayability: 'status_required', next_action: 'review.status' } as const;

export const FAILURE_CATALOG = {
  command_empty: { ...REJECTED, message: 'The command has no tokens' },
  verb_unknown: { ...REJECTED, message: 'The verb is not part of the review contract' },
  verb_unsupported: { ...STOPPED, message: 'The verb is not supported by this server version' },
  flag_forbidden: {
    ...REJECTED,
    message: 'The flag is not accepted: the workspace is fixed when the server starts',
  },
  flag_unknown: { ...REJECTED, message: 'The flag is not accepted by this verb' },
  flag_duplicate: { ...REJECTED, message: 'The flag was given more than once' },
  flag_value_missing: { ...REJECTED, message: 'The flag needs a value' },
  flag_value_invalid: { ...REJECTED, message: 'The flag value is not valid for this flag' },
  token_unexpected: { ...REJECTED, message: 'The command has a token that is not a flag of this verb' },
  invalid_lineage_id: { ...REJECTED, message: 'The lineage is not a canonical lowercase kebab-case identifier' },
  repository_layout_invalid: { ...STOPPED, message: 'The workspace is not a usable git repository' },
  repository_feature_unsupported: {
    ...STOPPED,
    message: 'The repository uses a git feature this server does not support',
  },
  review_state_corrupt: {
    ...NEEDS_MAINTAINER,
    phase: 'preflight',
    mutation_outcome: 'not_started',
    message: 'The stored review state is unreadable and needs a maintainer',
  },
  terminal_consumption_invalid: {
    ...NEEDS_MAINTAINER,
    message: 'A stored consumption fact is invalid and needs a maintainer',
  },
  review_store_lock_timeout: {
    ...REJECTED,
    authority_applicability: 'not_evaluated',
    retry_safe: true,
    replayability: 'exact_replay_safe',
    next_action: 'retry_with_bounded_backoff',
    message: 'The review store is busy',
  },
  review_state_immutable: { ...STATUS_REQUIRED, message: 'The write would change an immutable field' },
  review_state_transition_illegal: { ...STATUS_REQUIRED, message: 'The review state cannot make that transition' },
  request_invalid: { ...REJECTED, message: 'A request field is missing or not valid' },
  contract_unsupported: { ...REJECTED, message: 'The contract version is not supported by this server' },
  gate_invalid: { ...REJECTED, message: 'The gate is not one this server knows' },
  escalation_unpaired: { ...REJECTED, message: 'The escalation item and its reason must be given together' },
  escalation_item_invalid: { ...REJECTED, message: 'The escalation item must be an integer from 1 to 6' },
  escalation_reason_invalid: {
    ...REJECTED,
    message: 'The escalation reason must be one non-empty line of at most 500 bytes',
  },
  base_ref_unresolvable: { ...REJECTED, message: 'The base ref does not resolve to a commit' },
  worktree_dirty_without_committed_only: {
    ...REJECTED,
    message: 'The worktree has uncommitted changes; pass the committed-only flag',
  },
  untracked_inventory_undeclared: { ...REJECTED, message: 'The worktree has untracked files that were not declared' },
  stale_untracked_inventory: { ...REJECTED, message: 'The untracked files changed since the inventory was read' },
  intended_untracked_ineligible: { ...REJECTED, message: 'An intended path is not in the untracked inventory' },
  untracked_scope_undiscoverable: { ...REJECTED, message: 'The untracked files of the worktree cannot be listed' },
  no_pending_changes: { ...STOPPED, message: 'There are no pending changes to review' },
  lens_selection_unpaired: { ...REJECTED, message: 'The lenses and their reason must be given together' },
  lens_focus_conflict: { ...REJECTED, message: 'The focus cannot be combined with an explicit lens selection' },
  lens_unknown: { ...REJECTED, message: 'A named lens does not exist' },
  lens_repeated: { ...REJECTED, message: 'A lens was named more than once' },
  lens_reason_invalid: {
    ...REJECTED,
    message: 'The lenses reason must be one non-empty line of at most 500 bytes',
  },
  lenses_on_passive: { ...REJECTED, message: 'A passive change selects no lenses' },
  focus_unknown: { ...REJECTED, message: 'The focus is not a known lens' },
  target_evidence_invalid: { ...REJECTED, message: 'The target evidence is malformed' },
  stale_target_identity: {
    ...NEEDS_STATUS,
    message: 'The candidate changed since the target evidence was issued',
  },
  rdd_disabled: { ...STOPPED, message: 'RDD is turned off for this repository' },
  workspace_unavailable: {
    ...STOPPED,
    message: 'This session has no active workspace connector, so nothing was read or changed',
  },
  clone_mode_unavailable: { ...STOPPED, message: 'The clone-level mode cannot be read or written here' },
  clone_mode_revision_mismatch: {
    ...REJECTED,
    message: 'The clone-level mode changed since the revision the request named',
  },
  clone_mode_generation_exhausted: { ...STOPPED, message: 'The clone-level mode history is full' },
  global_mode_set_by_environment: {
    ...STOPPED,
    message: 'The global mode is set by the environment and cannot be changed here',
  },
  authority_absent: { ...NEEDS_STATUS, message: 'No review authority exists for this lineage' },
  revision_stale: { ...NEEDS_STATUS, message: 'The review record changed since the revision the request named' },
  state_not_approved: { ...NEEDS_STATUS, message: 'The review is not in an approved state' },
  target_mismatch: { ...REJECTED, message: 'The target does not match the one this review froze' },
  acknowledgement_missing: { ...STOPPED, message: 'The approved review holds no acknowledgement to match' },
  token_mismatch: { ...REJECTED, message: 'The acknowledgement token does not match' },
  not_pristine: { ...STOPPED, message: 'The review already captured results and cannot be invalidated' },
  authorization_mismatch: { ...REJECTED, message: 'The maintainer authorization does not match this lineage' },
  ...MAINTENANCE_REFUSALS,
  managed_assets_outdated: {
    ...STOPPED,
    message: 'The contract digest is not the one this server publishes',
  },
  internal_error: {
    phase: 'reconciliation',
    mutation_outcome: 'unknown',
    authority_applicability: 'ambiguous',
    retry_safe: false,
    replayability: 'status_required',
    next_action: 'review.status',
    message: 'The server failed unexpectedly',
  },
} as const satisfies Record<string, FailureEntry>;

export const FAILURE_CONTINUATIONS: ReadonlyMap<FailureCode, FailureContinuation> = new Map<
  FailureCode,
  FailureContinuation
>([
  ['managed_assets_outdated', { operation: 'read_resource', uri: 'rdd://contract/orchestrator' }],
  ['rdd_disabled', { operation: 'read_resource', uri: 'rdd://contract/orchestrator' }],
]);

export const THROWN_ERROR_CODES = [
  'review_state_corrupt',
  'review_store_lock_timeout',
  'review_state_immutable',
  'review_state_transition_illegal',
  'invalid_lineage_id',
  'terminal_consumption_invalid',
  'repository_layout_invalid',
  'repository_feature_unsupported',
] as const satisfies ReadonlyArray<FailureCode>;

export const REFUSAL_REASONS = [
  'request_invalid',
  'contract_unsupported',
  'gate_invalid',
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
  'target_evidence_invalid',
  'stale_target_identity',
  'rdd_disabled',
  'workspace_unavailable',
  'clone_mode_unavailable',
  'clone_mode_revision_mismatch',
  'clone_mode_generation_exhausted',
  'global_mode_set_by_environment',
  'authority_absent',
  'revision_stale',
  'state_not_approved',
  'target_mismatch',
  'acknowledgement_missing',
  'token_mismatch',
  'not_pristine',
  'authorization_mismatch',
  ...MAINTENANCE_REASONS,
] as const satisfies ReadonlyArray<FailureCode>;
