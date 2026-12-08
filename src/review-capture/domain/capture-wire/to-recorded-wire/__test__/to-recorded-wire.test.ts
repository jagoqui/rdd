import {
  compileSchema,
  createWireRecord,
  expectValid,
  LINEAGE,
  sha,
} from '#review-capture/domain/capture-wire/__test__/capture-wire.fixture.ts';
import schema from '#review-capture/domain/capture-wire/rdd-review-capture-recorded.schema.json' with { type: 'json' };
import { toRecordedWire } from '#review-capture/domain/capture-wire/to-recorded-wire/to-recorded-wire.ts';

const validate = compileSchema(schema);

describe('toRecordedWire', () => {
  it('reports the lineage state and both revisions of the committed record', () => {
    const record = createWireRecord({ status: 'correction_required' });

    const wire = toRecordedWire('review/capture-result', 'captured', LINEAGE, record);

    expect(wire).toEqual({
      schema: 'rdd.review-capture-recorded/v1',
      operation: 'review/capture-result',
      outcome: 'captured',
      lineage_id: LINEAGE,
      state: 'correction_required',
      phase_revision: sha('b'),
      store_revision: sha('a'),
    });
    expectValid(validate, wire);
  });

  it('reports only the identity of the call when no record was written', () => {
    const wire = toRecordedWire('review/capture-unachievable', 'unchanged', LINEAGE, undefined);

    expect(wire).toEqual({
      schema: 'rdd.review-capture-recorded/v1',
      operation: 'review/capture-unachievable',
      outcome: 'unchanged',
      lineage_id: LINEAGE,
    });
    expectValid(validate, wire);
  });
});
