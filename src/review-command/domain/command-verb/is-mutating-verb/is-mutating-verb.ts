import type { VerbName } from '#review-command/domain/command-verb/command-verb.model.ts';
import type { CommandFlags } from '#review-command/domain/parse-command/parse-command.model.ts';

const MUTATING_VERBS: ReadonlyArray<VerbName> = [
  'start',
  'capture-result',
  'capture-refuter',
  'capture-correction-plan',
  'capture-validation',
  'capture-unachievable',
  'acknowledge-approved',
  'invalidate',
  'abandon',
  'reclaim',
];

// `mode` mutates only when it enables or disables; `status` and an absent action only read.
const MODE_CHANGES: ReadonlyArray<string | undefined> = ['enable', 'disable'];

export const isMutatingVerb = (verb: VerbName, { action }: CommandFlags): boolean =>
  verb === 'mode' ? MODE_CHANGES.includes(action) : MUTATING_VERBS.includes(verb);
