import {
  compileSchema,
  expectValid,
  LINEAGE,
} from '#review-capture/domain/capture-wire/__test__/capture-wire.fixture.ts';
import { CAPTURE_WIRE_REJECTIONS } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import schema from '#review-capture/domain/capture-wire/rdd-review-capture-rejected.schema.json' with { type: 'json' };
import { toRejectedWire } from '#review-capture/domain/capture-wire/to-rejected-wire/to-rejected-wire.ts';

const validate = compileSchema(schema);

describe('toRejectedWire', () => {
  it('reports the operation, the lineage and the fixed reason', () => {
    expect(toRejectedWire('review/capture-refuter', LINEAGE, 'coverage')).toEqual({
      schema: 'rdd.review-capture-rejected/v1',
      operation: 'review/capture-refuter',
      lineage_id: LINEAGE,
      outcome: 'rejected',
      reason: 'coverage',
    });
  });

  it.each(CAPTURE_WIRE_REJECTIONS)('renders the reason %s as a valid wire', (reason) => {
    expectValid(validate, toRejectedWire('review/capture-result', LINEAGE, reason));
  });
});
