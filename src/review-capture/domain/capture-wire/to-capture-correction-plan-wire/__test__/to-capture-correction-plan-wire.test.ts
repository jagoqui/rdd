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
import rejectedSchema from '#review-capture/domain/capture-wire/rdd-review-capture-rejected.schema.json' with {
  type: 'json',
};
import { toCaptureCorrectionPlanWire } from '#review-capture/domain/capture-wire/to-capture-correction-plan-wire/to-capture-correction-plan-wire.ts';

describe('toCaptureCorrectionPlanWire', () => {
  it('renders a planned correction as the recorded wire', () => {
    const wire = toCaptureCorrectionPlanWire(LINEAGE, {
      kind: 'planned',
      record: createWireRecord({ status: 'correction_required' }),
    });

    expect(wire).toMatchObject({
      operation: 'review/capture-correction-plan',
      outcome: 'planned',
      state: 'correction_required',
    });
    expectValid(compileSchema(recordedSchema), wire);
  });

  it.each(['not_integer', 'not_positive'] as const)('renders the rejected line count %s', (reason) => {
    const wire = toCaptureCorrectionPlanWire(LINEAGE, { kind: 'rejected', reason });

    expect(wire).toMatchObject({ operation: 'review/capture-correction-plan', outcome: 'rejected', reason });
    expectValid(compileSchema(rejectedSchema), wire);
  });

  it('renders the exceeded budget as a refusal', () => {
    const wire = toCaptureCorrectionPlanWire(LINEAGE, { kind: 'refused', reason: 'correction_budget_exceeded' });

    expect(wire).toMatchObject({ outcome: 'refused', reason: 'correction_budget_exceeded' });
    expectValid(compileSchema(refusedSchema), wire);
  });
});
