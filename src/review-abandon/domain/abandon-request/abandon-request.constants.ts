export const LINEAGE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export const MAX_LINEAGE_BYTES = 128;

export const SHA256_IDENTITY = /^sha256:[0-9a-f]{64}$/u;

export const ABANDON_REASONS = ['operator_disposition', 'retired_schema'] as const;

export const MAX_ACTOR_BYTES = 200;
