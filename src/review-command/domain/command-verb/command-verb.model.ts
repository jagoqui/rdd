import type { VERB_SPECS } from '#review-command/domain/command-verb/command-verb.constants.ts';

export type VerbName = keyof typeof VERB_SPECS;

export interface VerbSpec {
  readonly positional?: string;
  readonly value: ReadonlyArray<string>;
  readonly boolean: ReadonlyArray<string>;
}
