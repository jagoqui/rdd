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

export const MAINTENANCE_REFUSALS = { ...RECLAIM_REFUSALS, ...REOPEN_REFUSALS, ...REPAIR_REFUSALS } as const;

export const MAINTENANCE_REASONS = [
  'authority_present',
  'residue_unsupported',
  'state_ineligible',
  'lens_not_admitted',
  'lineage_not_repairable',
  'plan_not_derivable',
  'plan_stale',
] as const;
