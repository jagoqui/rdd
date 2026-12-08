export const OVERRIDE_SCHEMA = 'rdd.rdd-mode-override/v1';

export const OVERRIDE_DIGEST_DOMAIN = 'rdd.rdd-mode-override-digest/v1';

export const MAX_GENERATION = 999_999_999;

export const GENERATION_DIGITS = 10;

export const REVISION_PATTERN = /^sha256:[0-9a-f]{64}$/;

export const OVERRIDE_KEYS = {
  schema: 'schema',
  generation: 'generation',
  previousRevision: 'previous_revision',
  mode: 'mode',
  recordedAt: 'recorded_at',
  revision: 'revision',
} as const;
