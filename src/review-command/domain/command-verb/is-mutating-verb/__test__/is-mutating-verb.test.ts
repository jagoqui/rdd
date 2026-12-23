import { VERB_NAMES } from '#review-command/domain/command-verb/command-verb.constants.ts';
import { isMutatingVerb } from '#review-command/domain/command-verb/is-mutating-verb/is-mutating-verb.ts';

describe('isMutatingVerb', () => {
  it.each([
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
  ] as const)('treats %s as mutating', (verb) => {
    expect(isMutatingVerb(verb, {})).toBe(true);
  });

  it.each(['capabilities', 'assess', 'status', 'validate', 'schema'] as const)('treats %s as read-only', (verb) => {
    expect(isMutatingVerb(verb, {})).toBe(false);
  });

  it('classifies every published verb', () => {
    const mutating = VERB_NAMES.filter((verb) => isMutatingVerb(verb, {}));
    expect(mutating).toHaveLength(13);
  });

  it('treats reopen-results as read-only only when it prepares', () => {
    expect(isMutatingVerb('reopen-results', { prepare: 'true' })).toBe(false);
    expect(isMutatingVerb('reopen-results', {})).toBe(true);
  });

  it.each(['repair', 'recover'] as const)('treats %s as read-only only when it runs the preflight', (verb) => {
    expect(isMutatingVerb(verb, { preflight: 'true' })).toBe(false);
    expect(isMutatingVerb(verb, {})).toBe(true);
  });

  it.each(['enable', 'disable'])('treats mode %s as mutating', (action) => {
    expect(isMutatingVerb('mode', { action })).toBe(true);
  });

  it.each([undefined, 'status'])('treats mode %s as read-only', (action) => {
    expect(isMutatingVerb('mode', action === undefined ? {} : { action })).toBe(false);
  });
});
