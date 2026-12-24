export const STATUS_PHASES = ['execute', 'collect', 'stop', 'refused'] as const;

export const STATUS_VIEW_URI = 'ui://rdd/status-view.html';

export const PHASE_LABELS = {
  execute: 'Next step ready',
  collect: 'Waiting for input',
  stop: 'Stopped',
  refused: 'Refused',
} as const;

// Fixed meaning per lens and role; the text label always travels with the color, which is never the only signal.
export const KNOWN_PENDING = [
  'risk',
  'resilience',
  'readability',
  'reliability',
  'refuter',
  'validator',
  'correction_plan',
  'untracked_selection',
] as const;

export const EMPTY_VIEW_TEXT = 'No review status to show yet. Call review_status to read it.';
