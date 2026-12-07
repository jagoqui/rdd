export const GATE_RESULT_SCHEMA_ID = 'rdd.review-gate-result/v1';

export const GATE_REASONS = {
  unmanaged: 'Delivery gates are informational; ordinary repository policy decides delivery.',
  disabledUnmanaged: 'RDD is turned off; ordinary repository policy decides delivery.',
} as const;
