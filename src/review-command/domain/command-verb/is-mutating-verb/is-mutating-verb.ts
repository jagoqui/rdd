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
  'reopen-results',
  'repair',
  'recover',
];

// `mode` mutates only when it enables or disables; `status` and an absent action only read.
const MODE_CHANGES: ReadonlyArray<string | undefined> = ['enable', 'disable'];

// `reopen-results --prepare` and `repair --preflight` and `recover --preflight` only preview what a maintainer would sign, so they read.
export const isMutatingVerb = (verb: VerbName, { action, prepare, preflight }: CommandFlags): boolean => {
  if (verb === 'mode') {
    return MODE_CHANGES.includes(action);
  }
  if (verb === 'reopen-results') {
    return prepare !== 'true';
  }
  return verb === 'repair' || verb === 'recover' ? preflight !== 'true' : MUTATING_VERBS.includes(verb);
};
