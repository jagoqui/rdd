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

export const MAINTENANCE_REFUSALS = { ...RECLAIM_REFUSALS, ...REOPEN_REFUSALS } as const;

export const MAINTENANCE_REASONS = [
  'authority_present',
  'residue_unsupported',
  'state_ineligible',
  'lens_not_admitted',
] as const;
