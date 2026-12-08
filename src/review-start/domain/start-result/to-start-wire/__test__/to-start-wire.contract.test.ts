import { Ajv2020 } from 'ajv/dist/2020.js';

import schema from '#review-start/domain/start-result/rdd-review-integration-start-v4.schema.json' with {
  type: 'json',
};
import type { StartRecord } from '#review-start/domain/start-result/start-record.model.ts';
import { REFUSAL_REASON_CODES, STOP_REASON_CODES } from '#review-start/domain/start-result/start-result.constants.ts';
import {
  toDeclinedWire,
  toStartedWire,
  toStartRefusedWire,
  toStartStopWire,
} from '#review-start/domain/start-result/to-start-wire/to-start-wire.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const REVISION = `sha256:${'e'.repeat(64)}`;
const record = (state: Partial<StartRecord['state']> = {}): StartRecord => ({
  revision: REVISION,
  state: {
    lineage: 'review-0123456789abcdef',
    status: 'reviewing',
    worktree: '/repo',
    target: {
      kind: 'current-changes',
      baseTree: 'a'.repeat(40),
      candidateTree: 'b'.repeat(40),
      identity: `sha256:${'c'.repeat(64)}`,
      pathsDigest: `sha256:${'d'.repeat(64)}`,
    },
    tier: 'medium',
    lenses: ['reliability'],
    correctionBudget: 3,
    changedLines: 6,
    consentChannel: 'relay',
    ...state,
  },
});
const counts = { changedPaths: 2, reasons: [{ code: 'executable_change', path: 'src/a.ts', detail: 'signal: auth' }] };
const created = toStartedWire({ action: 'created', record: record(), ...counts });
const closed = toStartedWire({
  action: 'closed',
  record: record({
    status: 'approved',
    tier: 'passive',
    lenses: [],
    consentChannel: 'none',
    acknowledgementToken: 'f'.repeat(64),
  }),
  ...counts,
});
const check = (value: unknown): boolean => validate(value);

describe('rdd.review-integration.start/v4 contract: accepted answers', () => {
  it('accepts created, replayed and closed', () => {
    const replayed = toStartedWire({
      action: 'replayed',
      record: record({ tier: 'high', lenses: ['risk', 'resilience'], lensesReason: 'why' }),
      ...counts,
    });

    expect(check(created), JSON.stringify(validate.errors)).toBe(true);
    expect(check(replayed), JSON.stringify(validate.errors)).toBe(true);
    expect(check(closed), JSON.stringify(validate.errors)).toBe(true);
  });

  it('accepts a high candidate with an escalation and a base ref', () => {
    const wire = toStartedWire({
      action: 'created',
      record: record({
        tier: 'high',
        escalation: { item: 2, id: 'security', reason: 'guard' },
        target: { ...record().state.target, kind: 'base-diff', baseRef: 'main' },
      }),
      ...counts,
    });

    expect(check(wire), JSON.stringify(validate.errors)).toBe(true);
  });

  it('accepts a stop that names only the kind and the identity of its target', () => {
    const stop = toStartStopWire('target_already_acknowledged', { target: record().state.target });

    expect(check(stop), JSON.stringify(validate.errors)).toBe(true);
  });

  it('accepts declined, every stop and every refusal', () => {
    expect(check(toDeclinedWire({ risk: 'high', changedPaths: 1, changedLines: 2 }))).toBe(true);
    expect(STOP_REASON_CODES.map((code) => check(toStartStopWire(code, { lineage: 'review-1' })))).not.toContain(false);
    expect(REFUSAL_REASON_CODES.map((code) => check(toStartRefusedWire(code)))).not.toContain(false);
  });
});

describe('rdd.review-integration.start/v4 contract: rejected answers', () => {
  it.each([
    ['an unknown field', { ...created, extra: true }],
    ['a created answer without the status transition', { ...created, next_transition: undefined }],
    ['a created answer that is approved', { ...created, state: 'approved' }],
    ['a created answer without lenses', { ...created, selected_lenses: [], lenses_required: false }],
    ['a created answer carrying an acknowledgement', { ...created, acknowledgement: closed.acknowledgement }],
    ['a closed answer without an acknowledgement', { ...closed, acknowledgement: undefined }],
    ['a closed answer carrying a transition', { ...closed, next_transition: created.next_transition }],
    ['a closed answer with lenses', { ...closed, selected_lenses: ['review-risk'] }],
    [
      'an acknowledgement with its arguments out of order',
      {
        ...closed,
        acknowledgement: {
          ...closed.acknowledgement,
          arguments: [...(closed.acknowledgement?.arguments ?? [])].reverse(),
        },
      },
    ],
    [
      'a declined answer with a lineage',
      { ...toDeclinedWire({ risk: 'high', changedPaths: 1, changedLines: 2 }), lineage_id: 'review-1' },
    ],
    ['a stop without its detail', { ...toStartStopWire('lineage_unknown', {}), stop: undefined }],
    ['a stop with a refusal reason', { ...toStartStopWire('lineage_unknown', {}), reason_code: 'no_pending_changes' }],
    ['a refusal with a stop reason', { ...toStartRefusedWire('lens_unknown'), reason_code: 'rdd_disabled' }],
    [
      'a created answer whose target has no frozen trees',
      { ...created, target: { kind: 'current-changes', identity: created.target.identity } },
    ],
    ['a malformed revision', { ...created, revision: 'sha1:abc' }],
    ['an unknown lens name', { ...created, selected_lenses: ['review-speed'] }],
  ])('rejects %s', (_, wire) => {
    expect(check(wire)).toBe(false);
  });
});
