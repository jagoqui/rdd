// A machine code: lowercase words joined by `_`, `.`, `-` or `/`. Sentences, paths with spaces and ids do not match.
export const REASON_CODE = /^[a-z][a-z0-9_./-]{0,63}$/;

// A verb name is a short lowercase word with dashes.
export const VERB_NAME = /^[a-z][a-z-]{0,31}$/;

export const UNKNOWN_VERB = 'unknown';

export const REASON_FIELDS = ['reason', 'code'] as const;

// A model name as backends spell it: `gpt-5.1`, `claude-sonnet-5-5`, `org/model:tag`.
export const MODEL_NAME = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/;

export const UNKNOWN_MODEL = 'unknown';
