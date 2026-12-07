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
import { toWithdrawUnachievableWire } from '#review-capture/domain/capture-wire/to-withdraw-unachievable-wire/to-withdraw-unachievable-wire.ts';

describe('toWithdrawUnachievableWire', () => {
  it('renders a removed declaration with the record it committed', () => {
    const wire = toWithdrawUnachievableWire(LINEAGE, { kind: 'withdrawn', removed: true, record: createWireRecord() });

    expect(wire).toMatchObject({
      operation: 'review/capture-unachievable',
      outcome: 'withdrawn',
      removed: true,
      state: 'reviewing',
    });
    expectValid(compileSchema(recordedSchema), wire);
  });

  it('renders a withdrawal with nothing to remove without record fields', () => {
    const wire = toWithdrawUnachievableWire(LINEAGE, { kind: 'withdrawn', removed: false });

    expect(wire).toEqual({
      schema: 'rdd.review-capture-recorded/v1',
      operation: 'review/capture-unachievable',
      outcome: 'withdrawn',
      lineage_id: LINEAGE,
      removed: false,
    });
    expectValid(compileSchema(recordedSchema), wire);
  });

  it('renders a refused withdrawal', () => {
    const wire = toWithdrawUnachievableWire(LINEAGE, { kind: 'refused', reason: 'slot_unavailable' });

    expect(wire).toMatchObject({ outcome: 'refused', reason: 'slot_unavailable' });
    expectValid(compileSchema(refusedSchema), wire);
  });
});
