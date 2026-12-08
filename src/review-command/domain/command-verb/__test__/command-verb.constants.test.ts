import { parseCommand } from '#review-command/domain/parse-command/parse-command.ts';

const START_FLAGS = [
  'contract',
  'contract-digest',
  'agent',
  'target-evidence',
  'target',
  'base-ref',
  'committed-only',
  'focus',
  'lenses',
  'lenses-reason',
  'escalate-item',
  'escalate-reason',
  'locale',
  'consent',
];
const BOUND_STATUS_FLAGS = [
  'contract',
  'contract-digest',
  'agent',
  'next-transition',
  'lineage',
  'revision',
  'target',
  'target-evidence',
];
const BINDING_FLAGS = ['lineage', 'target', 'expected-revision', 'agent'];

const accepts = (verb: string, flags: ReadonlyArray<string>): boolean =>
  flags.every((flag) => parseCommand([verb, `--${flag}=true`]).kind === 'parsed');

describe('verb catalog', () => {
  it.each([
    ['start', START_FLAGS],
    ['status', BOUND_STATUS_FLAGS],
    ['acknowledge-approved', [...BINDING_FLAGS, 'token']],
    ['capture-result', [...BINDING_FLAGS, 'lens', 'order', 'subject-hash']],
    ['capture-unachievable', [...BINDING_FLAGS, 'lens', 'order', 'subject-hash', 'reason', 'detail']],
    ['capture-refuter', BINDING_FLAGS],
    ['capture-correction-plan', [...BINDING_FLAGS, 'request-hash', 'correction-lines']],
    ['capture-validation', [...BINDING_FLAGS, 'request-hash']],
    ['assess', ['base-ref', 'escalate-item', 'escalate-reason', 'agent']],
    ['validate', ['gate', 'agent']],
    ['invalidate', ['lineage', 'expected-revision', 'reason']],
    ['abandon', ['lineage', 'expected-revision', 'reason', 'actor', 'maintainer-authorization']],
    ['capabilities', ['contract', 'agent']],
    ['mode', ['scope', 'expected-revision']],
    ['schema', ['name']],
  ])('%s accepts every flag the server renders or the agent supplies', (verb, flags) => {
    expect(accepts(verb, flags)).toBe(true);
  });

  it('accepts --withdraw on capture-unachievable only as a boolean', () => {
    expect(parseCommand(['capture-unachievable', '--withdraw'])).toMatchObject({
      kind: 'parsed',
      flags: { withdraw: 'true' },
    });
  });

  it.each(['recover', 'repair', 'reopen-results', 'reclaim', 'inspect-authority', 'store-reset', 'stop-hook', 'sync'])(
    'keeps %s out of the catalog as unsupported',
    (verb) => {
      expect(parseCommand([verb])).toMatchObject({ kind: 'rejected', code: 'verb_unsupported' });
    },
  );
});
