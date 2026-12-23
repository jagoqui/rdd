export const LINEAGE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export const MAX_LINEAGE_BYTES = 128;

export const SHA256_IDENTITY = /^sha256:[0-9a-f]{64}$/u;

export const MAX_LINE_BYTES = 256;

export const REOPEN_LENSES = ['risk', 'resilience', 'readability', 'reliability'] as const;

// Repeatable flags reach a handler joined with a NUL, in order.
export const LENS_SEPARATOR = '\0';
