export const EDGE_PROBLEMS = {
  missingPredecessor: 'missing predecessor',
  revisionChanged: 'predecessor revision changed',
  targetUnchanged: 'recovery target unchanged',
  fork: 'recovery fork',
  cycle: 'recovery cycle',
} as const;

// `abandon` accepts any lineage whatever its state, so every invalid edge's successor can leave through it.
export const ABANDON_EXIT = 'review abandon';
