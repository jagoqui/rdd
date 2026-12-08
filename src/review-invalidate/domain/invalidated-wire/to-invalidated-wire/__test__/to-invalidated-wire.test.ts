import { Ajv2020 } from 'ajv/dist/2020.js';

import schema from '#review-invalidate/domain/invalidated-wire/rdd-review-invalidated.schema.json' with {
  type: 'json',
};
import { toInvalidatedWire } from '#review-invalidate/domain/invalidated-wire/to-invalidated-wire/to-invalidated-wire.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);

describe('toInvalidatedWire', () => {
  it('reports the lineage as invalidated at its new revision', () => {
    const wire = toInvalidatedWire('review-a', `sha256:${'b'.repeat(64)}`);

    expect(wire).toEqual({
      schema: 'rdd.review-invalidated/v1',
      operation: 'review/invalidate',
      lineage_id: 'review-a',
      state: 'invalidated',
      store_revision: `sha256:${'b'.repeat(64)}`,
    });
    expect(validate(wire), JSON.stringify(validate.errors)).toBe(true);
  });
});
