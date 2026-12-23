export const REJECTED = {
  phase: 'preflight',
  mutation_outcome: 'not_started',
  authority_applicability: 'not_evaluated',
  retry_safe: false,
  replayability: 'not_replayable',
  next_action: 'correct_request',
} as const;

export const STOPPED = { ...REJECTED, next_action: 'stop' } as const;

// `reclaim` stops on what the directory holds: authority it must not move, or entries a byte copy cannot preserve.
export const RECLAIM_REFUSALS = {
  authority_present: {
    ...STOPPED,
    message: 'The lineage directory holds review authority, so reclaim cannot quarantine it',
  },
  residue_unsupported: {
    ...STOPPED,
    message: 'The lineage directory holds entries other than regular files, so reclaim cannot copy it',
  },
} as const;

// `reopen-results` stops on what the lineage holds: a state or lens it cannot reopen, never on the caller's input alone.
export const REOPEN_REFUSALS = {
  state_ineligible: {
    ...STOPPED,
    message: 'The review is not in a state whose admitted results can be reopened',
  },
  lens_not_admitted: {
    ...STOPPED,
    message: 'A named lens has no admitted result to reopen in this lineage',
  },
} as const;

// `repair` re-derives its plan under the lock: a lineage outside the one class it ports, a store it cannot read whole, or
// a plan that moved since the preflight each stop it before anything is quarantined.
export const REPAIR_REFUSALS = {
  lineage_not_repairable: {
    ...STOPPED,
    message: 'The lineage is not an escalated review whose targeted validator rejected the correction',
  },
  plan_not_derivable: {
    ...STOPPED,
    message: 'The authority store cannot be read whole, so no repair plan can be derived',
  },
  plan_stale: {
    ...REJECTED,
    message: 'The repair plan changed since the preflight; run repair --preflight again',
  },
} as const;

// `recover` creates a successor only where the predecessor is a closed, consented lineage that has not been recovered
// yet and the new target actually moved; each of these stops it before anything is written.
export const RECOVER_REFUSALS = {
  lineage_not_recoverable: {
    ...STOPPED,
    message: 'The lineage is not a closed review that can be recovered with this disposition',
  },
  recovery_scope_unchanged: {
    ...STOPPED,
    message: 'The target did not change, so recovering the lineage would repeat its verdict',
  },
  predecessor_already_recovered: {
    ...STOPPED,
    message: 'The lineage already has a successor; it can be recovered only once',
  },
  successor_occupied: {
    ...STOPPED,
    message: 'The successor lineage id already holds another review authority',
  },
} as const;

// `list-repositories` stops on the roots the server was started with, never on the caller's input.
const ROOT_REFUSALS = {
  root_unavailable: {
    ...STOPPED,
    message: 'An allowed root does not exist or cannot be resolved',
  },
  repository_name_collision: {
    ...STOPPED,
    message: 'Two repositories under the allowed roots share one published name',
  },
  repository_unknown: {
    ...STOPPED,
    message: 'No allowed repository has that name; list-repositories publishes the names',
  },
  root_escape: {
    ...STOPPED,
    message: 'The named repository resolves outside the allowed roots',
  },
} as const;

const ROOT_REASONS = ['root_unavailable', 'repository_name_collision', 'repository_unknown', 'root_escape'] as const;

export const MAINTENANCE_REFUSALS = {
  ...RECLAIM_REFUSALS,
  ...REOPEN_REFUSALS,
  ...REPAIR_REFUSALS,
  ...RECOVER_REFUSALS,
  ...ROOT_REFUSALS,
} as const;

export const MAINTENANCE_REASONS = [
  'authority_present',
  'residue_unsupported',
  'state_ineligible',
  'lens_not_admitted',
  'lineage_not_repairable',
  'plan_not_derivable',
  'plan_stale',
  'lineage_not_recoverable',
  'recovery_scope_unchanged',
  'predecessor_already_recovered',
  'successor_occupied',
  ...ROOT_REASONS,
] as const;
