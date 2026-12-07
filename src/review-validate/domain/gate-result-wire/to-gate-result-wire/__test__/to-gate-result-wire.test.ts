import { Ajv2020 } from 'ajv/dist/2020.js';

import schema from '#review-validate/domain/gate-result-wire/rdd-review-gate-result.schema.json' with { type: 'json' };
import { toGateResultWire } from '#review-validate/domain/gate-result-wire/to-gate-result-wire/to-gate-result-wire.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);

describe('toGateResultWire', () => {
  it.each([
    [true, 'unmanaged'],
    [false, 'disabled/unmanaged'],
  ] as const)('never allows delivery (enabled=%s reports %s)', (enabled, delivery) => {
    const wire = toGateResultWire('pre-push', enabled);

    expect(wire).toMatchObject({
      schema: 'rdd.review-gate-result/v1',
      result: 'invalidated',
      allowed: false,
      action: 'repository-policy',
      context: { gate: 'pre-push' },
      delivery,
    });
    expect(validate(wire), JSON.stringify(validate.errors)).toBe(true);
  });

  it('words the reason differently when RDD is off', () => {
    expect(toGateResultWire('release', true).reason).not.toBe(toGateResultWire('release', false).reason);
  });
});
