import { Ajv2020 } from 'ajv/dist/2020.js';
import {
  acknowledgementTransition,
  freshStartTransition,
} from '#review-start/domain/start-result/execute-transition/build-execute-transitions.ts';
import schema from '#review-start/domain/start-result/rdd-review-status.schema.json' with { type: 'json' };
import type { ReviewedTarget } from '#review-start/domain/start-result/start-record.model.ts';
import { REFUSAL_REASON_CODES, STOP_REASON_CODES } from '#review-start/domain/start-result/start-result.constants.ts';
import {
  toStatusExecuteWire,
  toStatusRefusedWire,
  toStatusStopWire,
} from '#review-start/domain/start-result/to-status-wire/to-status-wire.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const IDENTITY = `sha256:${'c'.repeat(64)}`;
const REVISION = `sha256:${'e'.repeat(64)}`;
const target: ReviewedTarget = {
  kind: 'base-diff',
  baseRef: 'main',
  baseTree: 'a'.repeat(40),
  candidateTree: 'b'.repeat(40),
  identity: IDENTITY,
  pathsDigest: `sha256:${'d'.repeat(64)}`,
};
const fresh = toStatusExecuteWire(
  target,
  freshStartTransition([{ name: 'contract', value: 'rdd.review-integration/v2' }]),
);
const approved = toStatusExecuteWire(
  target,
  acknowledgementTransition({
    lineage: 'review-0123456789abcdef',
    targetIdentity: IDENTITY,
    revision: REVISION,
    token: 'f'.repeat(64),
  }),
  { lineage: 'review-0123456789abcdef', revision: REVISION },
);
const stopWire = toStatusStopWire('lineage_unknown', {});
const check = (value: unknown): boolean => validate(value);

describe('rdd.review-status/v1 contract: accepted answers', () => {
  it('accepts the fresh START invocation and the approved acknowledgement', () => {
    expect(check(fresh), JSON.stringify(validate.errors)).toBe(true);
    expect(check(approved), JSON.stringify(validate.errors)).toBe(true);
  });

  it.each(STOP_REASON_CODES)('accepts the stop %s', (code) => {
    const wire = toStatusStopWire(code, {
      target,
      lineage: 'review-0123456789abcdef',
      revision: REVISION,
      source: 'clone',
      continuation: { kind: 'command', command: ['mode', 'enable'] },
    });

    expect(check(wire), JSON.stringify(validate.errors)).toBe(true);
  });

  it.each(REFUSAL_REASON_CODES)('accepts the refusal %s', (code) => {
    expect(check(toStatusRefusedWire(code)), JSON.stringify(validate.errors)).toBe(true);
  });

  it('accepts a workspace setting continuation without a target', () => {
    const continuation = { kind: 'setting', key: 'capabilities.rdd.enabled', value: true } as const;

    expect(check(toStatusStopWire('rdd_disabled', { source: 'workspace', continuation }))).toBe(true);
  });
});

describe('rdd.review-status/v1 contract: an unknown lineage the caller named', () => {
  it.each([
    ['a path traversal', '../../etc/passwd'],
    ['upper case letters', 'Review-1'],
    ['a doubled separator', 'review--1'],
    ['an empty text', ''],
    ['a text beyond the lineage length', 'a'.repeat(129)],
  ])('answers a valid envelope without echoing %s', (_label, lineage) => {
    const wire = toStatusStopWire('lineage_unknown', { lineage });

    expect(check(wire), JSON.stringify(validate.errors)).toBe(true);
    expect(wire).not.toHaveProperty('lineage_id');
  });

  it('keeps the schema strict about a lineage id that does not match its pattern', () => {
    expect(check({ ...toStatusStopWire('lineage_unknown', {}), lineage_id: '../../etc/passwd' })).toBe(false);
  });
});

describe('rdd.review-status/v1 contract: rejected answers', () => {
  it.each([
    ['an unknown field', { ...fresh, extra: true }],
    ['an execute without a transition', { ...fresh, next_transition: undefined }],
    ['an execute carrying a stop reason', { ...fresh, reason_code: 'rdd_disabled' }],
    [
      'a stop carrying a transition',
      { ...toStatusStopWire('lineage_unknown', {}), next_transition: fresh.next_transition },
    ],
    [
      'a stop with an execute reason',
      { ...toStatusStopWire('lineage_unknown', {}), reason_code: 'fresh_target_ready' },
    ],
    ['a refusal with a stop reason', { ...toStatusRefusedWire('no_pending_changes'), reason_code: 'rdd_disabled' }],
    ['a refusal carrying a target', { ...toStatusRefusedWire('no_pending_changes'), target: fresh.target }],
    ['an unknown action', { ...fresh, action: 'resolve' }],
    ['a collect without its inputs', { ...fresh, action: 'collect' }],
    ['a malformed target identity', { ...fresh, target: { kind: 'current-changes', identity: 'sha1:x' } }],
    ['a stop with a partial forecast', { ...stopWire, forecast: { ...stopWire.forecast, horizon: 'partial' } }],
    ['an execute with a terminal forecast', { ...fresh, forecast: { ...fresh.forecast, horizon: 'terminal' } }],
    [
      'a forecast with two steps',
      { ...fresh, forecast: { ...fresh.forecast, steps: [...fresh.forecast.steps, ...fresh.forecast.steps] } },
    ],
    [
      'a forecast step that is not the first',
      { ...fresh, forecast: { horizon: 'partial', steps: [{ ...fresh.forecast.steps[0], step: 2 }] } },
    ],
    [
      'a forecast step with an empty description',
      { ...fresh, forecast: { horizon: 'partial', steps: [{ ...fresh.forecast.steps[0], description: '' }] } },
    ],
    ['a refusal carrying a forecast', { ...toStatusRefusedWire('no_pending_changes'), forecast: fresh.forecast }],
    [
      'an operation outside START and acknowledgement',
      { ...fresh, next_transition: { ...fresh.next_transition, operation: 'review.abandon' } },
    ],
  ])('rejects %s', (_, wire) => {
    expect(check(wire)).toBe(false);
  });
});
