import { Ajv2020 } from 'ajv/dist/2020.js';
import schema from '#review-abandon/domain/abandoned-wire/rdd-review-abandoned.schema.json' with { type: 'json' };
import { toAbandonedWire } from '#review-abandon/domain/abandoned-wire/to-abandoned-wire/to-abandoned-wire.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);

describe('toAbandonedWire', () => {
  it.each(['operator_disposition', 'retired_schema'] as const)('reports the discarded authority for %s', (reason) => {
    const wire = toAbandonedWire('review-abc', reason);

    expect(wire).toEqual({
      schema: 'rdd.review-abandoned/v1',
      operation: 'review/abandon',
      action: 'abandoned',
      lineage_id: 'review-abc',
      reason,
      authority: 'discarded',
    });
    expect(validate(wire), JSON.stringify(validate.errors)).toBe(true);
  });

  it('rejects an envelope with an extra field or another reason, as the schema is closed', () => {
    expect(validate({ extra: true })).toBe(false);
    expect(validate({ ...toAbandonedWire('review-abc', 'retired_schema'), reason: 'because' })).toBe(false);
  });
});
