export const COLLECT_ACTION = 'collect';

export const COLLECT_REASON_CODES = [
  'reviewer_results_required',
  'provider_refuter_required',
  'correction_plan_required',
  'targeted_validation_required',
  'targeted_validation_inconclusive_recapture_required',
  'intended_untracked_selection_required',
] as const;

export const COLLECT_ROLES = ['lens', 'refuter', 'validator', 'correction_plan', 'untracked_selection'] as const;
