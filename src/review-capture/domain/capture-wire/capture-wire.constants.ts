import { REJECTION_REASONS } from '#review-capture/domain/admission/admission.constants.ts';

export const RECORDED_SCHEMA_ID = 'rdd.review-capture-recorded/v1';
export const REJECTED_SCHEMA_ID = 'rdd.review-capture-rejected/v1';
export const REFUSED_SCHEMA_ID = 'rdd.review-capture-refused/v1';
export const UNAVAILABLE_SCHEMA_ID = 'rdd.review-capture-unavailable/v1';
export const DRY_RUN_SCHEMA_ID = 'rdd.review-capture-result-dry-run/v1';

export const CAPTURE_OPERATION_IDS = {
  lens: 'review/capture-result',
  refuter: 'review/capture-refuter',
  correctionPlan: 'review/capture-correction-plan',
  validation: 'review/capture-validation',
  unachievable: 'review/capture-unachievable',
} as const;

export const CAPTURE_WIRE_REFUSALS = [
  'record_missing',
  'capture_binding_mismatch',
  'slot_unavailable',
  'reviewer_unavailable',
  'lens_context_budget_exceeded',
  'candidate_unreadable',
  'capture_conflict',
  'correction_budget_exceeded',
  'validator_attempts_exhausted',
  'empty_correction',
  'invalid_unachievable_declaration',
] as const;

export const CAPTURE_WIRE_REJECTIONS = [...REJECTION_REASONS, 'not_integer', 'not_positive'] as const;

export const UNAVAILABLE_REASON_PATTERN = /^[a-z][a-z0-9_]{0,63}$/u;
export const UNAVAILABLE_REASON_FALLBACK = 'unavailable_reason_unspecified';
