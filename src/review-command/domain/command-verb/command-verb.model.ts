import type { VERB_SPECS } from '#review-command/domain/command-verb/command-verb.constants.ts';

export type VerbName = keyof typeof VERB_SPECS;

export interface VerbSpec {
  readonly positional?: string;
  readonly value: ReadonlyArray<string>;
  readonly boolean: ReadonlyArray<string>;
  // Value flags that may appear more than once; their occurrences are joined with a NUL, in order.
  readonly repeatable?: ReadonlyArray<string>;
}
