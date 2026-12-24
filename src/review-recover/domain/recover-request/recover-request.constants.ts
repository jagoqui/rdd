export const RECOVER_DISPOSITIONS = ['scope_changed', 'invalidated', 'escalated'] as const;

export const LINEAGE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export const MAX_LINEAGE_BYTES = 128;

export const SHA256_IDENTITY = /^sha256:[0-9a-f]{64}$/u;

export const MAX_LINE_BYTES = 256;

// The signed text is nine short lines, so a generous bound still refuses a pasted file.
export const MAX_AUTHORIZATION_BYTES = 2048;
