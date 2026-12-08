import {
  compileSchema,
  createWireRecord,
  expectValid,
  LINEAGE,
} from '#review-capture/domain/capture-wire/__test__/capture-wire.fixture.ts';
import recordedSchema from '#review-capture/domain/capture-wire/rdd-review-capture-recorded.schema.json' with {
  type: 'json',
};
import refusedSchema from '#review-capture/domain/capture-wire/rdd-review-capture-refused.schema.json' with {
  type: 'json',
};
import { toDeclareUnachievableWire } from '#review-capture/domain/capture-wire/to-declare-unachievable-wire/to-declare-unachievable-wire.ts';

describe('toDeclareUnachievableWire', () => {
  it('renders a declared slot as the recorded wire', () => {
    const wire = toDeclareUnachievableWire(LINEAGE, { kind: 'declared', record: createWireRecord() });

    expect(wire).toMatchObject({ operation: 'review/capture-unachievable', outcome: 'declared', state: 'reviewing' });
    expectValid(compileSchema(recordedSchema), wire);
  });

  it('renders an identical repeated declaration as unchanged', () => {
    const wire = toDeclareUnachievableWire(LINEAGE, { kind: 'unchanged' });

    expect(wire).toEqual({
      schema: 'rdd.review-capture-recorded/v1',
      operation: 'review/capture-unachievable',
      outcome: 'unchanged',
      lineage_id: LINEAGE,
    });
    expectValid(compileSchema(recordedSchema), wire);
  });

  it('renders an invalid declaration as a refusal', () => {
    const wire = toDeclareUnachievableWire(LINEAGE, { kind: 'refused', reason: 'invalid_unachievable_declaration' });

    expect(wire).toMatchObject({ outcome: 'refused', reason: 'invalid_unachievable_declaration' });
    expectValid(compileSchema(refusedSchema), wire);
  });
});
