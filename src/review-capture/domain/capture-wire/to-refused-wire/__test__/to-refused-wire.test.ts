import {
  compileSchema,
  expectValid,
  LINEAGE,
} from '#review-capture/domain/capture-wire/__test__/capture-wire.fixture.ts';
import { CAPTURE_WIRE_REFUSALS } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import schema from '#review-capture/domain/capture-wire/rdd-review-capture-refused.schema.json' with { type: 'json' };
import { toRefusedWire } from '#review-capture/domain/capture-wire/to-refused-wire/to-refused-wire.ts';

const validate = compileSchema(schema);

describe('toRefusedWire', () => {
  it('reports the operation, the lineage and the fixed refusal code', () => {
    expect(toRefusedWire('review/capture-validation', LINEAGE, 'record_missing')).toEqual({
      schema: 'rdd.review-capture-refused/v1',
      operation: 'review/capture-validation',
      lineage_id: LINEAGE,
      outcome: 'refused',
      reason: 'record_missing',
    });
  });

  it.each(CAPTURE_WIRE_REFUSALS)('renders the refusal %s as a valid wire', (reason) => {
    expectValid(validate, toRefusedWire('review/capture-result', LINEAGE, reason));
  });
});
