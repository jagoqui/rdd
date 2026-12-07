import type { FailureCode, FailureEntry } from '#review-command/domain/failure-envelope/failure-envelope.model.ts';

export const FAILURE_SCHEMA_ID = 'rdd.review-integration.failure/v2';

export const FAILURE_CONTRACT_ID = 'rdd.review-integration/v2';

export const SAFE_DETAIL = /^[A-Za-z0-9._-]{1,64}$/u;

export const CANONICAL_LINEAGE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export const MAX_LINEAGE_LENGTH = 128;

const REJECTED = {
  phase: 'preflight',
  mutation_outcome: 'not_started',
  authority_applicability: 'not_evaluated',
  retry_safe: false,
  replayability: 'not_replayable',
  next_action: 'correct_request',
} as const;

const STOPPED = { ...REJECTED, next_action: 'stop' } as const;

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
  flag_value_invalid: { ...REJECTED, message: 'The flag value is not true or false' },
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
