import { Ajv2020 } from 'ajv/dist/2020.js';
import { buildCollectTransition } from '#review-start/domain/start-result/collect-transition/build-collect-transition.ts';
import { COLLECT_REASON_CODES } from '#review-start/domain/start-result/collect-transition/collect-transition.constants.ts';
import schema from '#review-start/domain/start-result/rdd-review-status.schema.json' with { type: 'json' };
import type { ReviewedTarget } from '#review-start/domain/start-result/start-record.model.ts';
import {
  toStatusRefusedWire,
  toStatusStopWire,
} from '#review-start/domain/start-result/to-status-wire/to-status-wire.ts';
import { toUntrackedCollectWire } from '#review-start/domain/start-result/to-status-wire/to-untracked-collect-wire.ts';
import { toTargetWire } from '#review-start/domain/start-result/to-target-wire/to-target-wire.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const REVISION = `sha256:${'e'.repeat(64)}`;
const LINEAGE = 'review-0123456789abcdef';
const target: ReviewedTarget = {
  kind: 'base-diff',
  baseRef: 'main',
  baseTree: 'a'.repeat(40),
  candidateTree: 'b'.repeat(40),
  identity: `sha256:${'c'.repeat(64)}`,
  pathsDigest: `sha256:${'d'.repeat(64)}`,
};
const bindingArguments = [
  { name: 'lineage', value: LINEAGE },
  { name: 'target', value: target.identity },
  { name: 'expected-revision', value: REVISION },
];
const collect = buildCollectTransition('reviewer_results_required', { target, lineage: LINEAGE, revision: REVISION }, [
  { role: 'lens', lens: 'risk', order: 0, operation: 'review.capture-result', arguments: bindingArguments },
  { role: 'lens', lens: 'reliability', order: 1, operation: 'review.capture-result', arguments: bindingArguments },
]);
const [firstInput] = collect.inputs;
const check = (value: unknown): boolean => validate(value);
const UNBOUND_REASON = 'intended_untracked_selection_required';
const inventory = ['notes.txt', 'src/new.ts'];
const digest = `sha256:${'f'.repeat(64)}`;
const untrackedWire = toUntrackedCollectWire({ inventory, digest }, [
  { name: 'contract', value: 'rdd.review-integration/v2' },
]);

describe('rdd.review-status/v1 contract: collect answers', () => {
  it.each(COLLECT_REASON_CODES.filter((code) => code !== UNBOUND_REASON))(
    'accepts the collect reason %s',
    (reasonCode) => {
      const wire = buildCollectTransition(reasonCode, { target, lineage: LINEAGE, revision: REVISION }, [
        { role: 'validator', operation: 'review.capture-validation', arguments: bindingArguments },
      ]);

      expect(check(wire), JSON.stringify(validate.errors)).toBe(true);
    },
  );

  it('accepts several lens inputs and a correction plan input', () => {
    const wire = buildCollectTransition('correction_plan_required', { target, lineage: LINEAGE, revision: REVISION }, [
      { role: 'correction_plan', operation: 'review.capture-correction-plan', arguments: bindingArguments },
    ]);

    expect(check(collect), JSON.stringify(validate.errors)).toBe(true);
    expect(check(wire), JSON.stringify(validate.errors)).toBe(true);
  });

  it('accepts an argument that only carries its token', () => {
    const token = '--lineage=review-0123456789abcdef';

    expect(check({ ...collect, inputs: [{ ...firstInput, arguments: [{ token }] }] })).toBe(true);
  });
});

describe('rdd.review-status/v1 contract: the untracked selection collect', () => {
  it('is accepted and carries the inventory, its digest and the answering command', () => {
    expect(check(untrackedWire), JSON.stringify(validate.errors)).toBe(true);
    expect(untrackedWire.inputs[0]).toMatchObject({
      role: 'untracked_selection',
      operation: 'review.status',
      expected_untracked_inventory: digest,
      eligible_paths: inventory,
    });
    expect(untrackedWire.inputs[0].command).toContain(`--expected-untracked-inventory=${digest}`);
  });

  it.each([
    ['a target', { target: toTargetWire(target) }],
    ['a lineage', { lineage_id: LINEAGE }],
    ['a revision', { revision: REVISION }],
    ['two inputs', { inputs: [untrackedWire.inputs[0], untrackedWire.inputs[0]] }],
    ['a malformed digest', { inputs: [{ ...untrackedWire.inputs[0], expected_untracked_inventory: 'abc' }] }],
  ])('rejects %s', (_name, extra) => {
    expect(check({ ...untrackedWire, ...extra })).toBe(false);
  });

  it('is not accepted for any other reason code', () => {
    expect(check({ ...untrackedWire, reason_code: 'reviewer_results_required' })).toBe(false);
  });
});

describe('rdd.review-status/v1 contract: rejected collect answers', () => {
  it.each([
    ['an unknown field', { ...collect, extra: true }],
    ['a collect without inputs', { ...collect, inputs: undefined }],
    ['a collect with an empty input list', { ...collect, inputs: [] }],
    ['a collect without a lineage', { ...collect, lineage_id: undefined }],
    ['a collect without a revision', { ...collect, revision: undefined }],
    ['a collect without a target', { ...collect, target: undefined }],
    ['a collect carrying a stop reason', { ...collect, reason_code: 'rdd_disabled' }],
    ['a collect carrying an execute reason', { ...collect, reason_code: 'fresh_target_ready' }],
    ['a collect carrying a transition', { ...collect, next_transition: { kind: 'execute' } }],
    ['a collect carrying a stop', { ...collect, stop: { description: 'x' } }],
    ['a collect carrying a description', { ...collect, description: 'x' }],
    ['an input with an unknown role', { ...collect, inputs: [{ ...firstInput, role: 'judge' }] }],
    ['an input with an unknown lens', { ...collect, inputs: [{ ...firstInput, lens: 'speed' }] }],
    ['an input with a negative order', { ...collect, inputs: [{ ...firstInput, order: -1 }] }],
    ['an input with an unknown field', { ...collect, inputs: [{ ...firstInput, extra: 1 }] }],
    ['an input without a command', { ...collect, inputs: [{ ...firstInput, command: undefined }] }],
    ['an input without arguments', { ...collect, inputs: [{ ...firstInput, arguments: undefined }] }],
    ['an operation outside the review namespace', { ...collect, inputs: [{ ...firstInput, operation: 'rm' }] }],
    [
      'a command that names the binary',
      { ...collect, inputs: [{ ...firstInput, command: 'rdd review.capture-result' }] },
    ],
    [
      'a command carrying a cwd',
      { ...collect, inputs: [{ ...firstInput, command: 'review.capture-result --cwd=/tmp' }] },
    ],
    ['a token without the flag form', { ...collect, inputs: [{ ...firstInput, arguments: [{ token: 'rdd' }] }] }],
    [
      'a token carrying a cwd',
      { ...collect, inputs: [{ ...firstInput, arguments: [{ name: 'cwd', value: '/tmp', token: '--cwd=/tmp' }] }] },
    ],
    [
      'an argument with an unknown field',
      { ...collect, inputs: [{ ...firstInput, arguments: [{ token: '--a=b', x: 1 }] }] },
    ],
    ['a stop that carries inputs', { ...toStatusStopWire('lineage_unknown', {}), inputs: collect.inputs }],
    ['a refusal that carries inputs', { ...toStatusRefusedWire('no_pending_changes'), inputs: collect.inputs }],
  ])('rejects %s', (_label, wire) => {
    expect(check(wire)).toBe(false);
  });
});
