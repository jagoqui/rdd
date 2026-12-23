export const REJECTED = {
  phase: 'preflight',
  mutation_outcome: 'not_started',
  authority_applicability: 'not_evaluated',
  retry_safe: false,
  replayability: 'not_replayable',
  next_action: 'correct_request',
} as const;

export const STOPPED = { ...REJECTED, next_action: 'stop' } as const;
