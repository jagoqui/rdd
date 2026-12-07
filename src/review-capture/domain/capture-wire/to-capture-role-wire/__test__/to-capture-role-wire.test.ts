import {
  compileSchema,
  createWireRecord,
  expectValid,
  LINEAGE,
  sha,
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
import unavailableSchema from '#review-capture/domain/capture-wire/rdd-review-capture-unavailable.schema.json' with {
  type: 'json',
};
import { toCaptureRoleWire } from '#review-capture/domain/capture-wire/to-capture-role-wire/to-capture-role-wire.ts';

const OPERATION = 'review/capture-refuter';

describe('toCaptureRoleWire', () => {
  it('renders a captured role as the recorded wire of the committed record', () => {
    const wire = toCaptureRoleWire(OPERATION, LINEAGE, { kind: 'captured', record: createWireRecord() });

    expect(wire).toMatchObject({
      schema: 'rdd.review-capture-recorded/v1',
      operation: OPERATION,
      outcome: 'captured',
      state: 'reviewing',
      phase_revision: sha('b'),
    });
    expectValid(compileSchema(recordedSchema), wire);
  });

  it('renders a rejected role with its fixed reason and never the detail', () => {
    const wire = toCaptureRoleWire(OPERATION, LINEAGE, {
      kind: 'rejected',
      rejection: { kind: 'rejected', reason: 'out_of_scope', detail: 'finding text at /home/user/a.ts' },
    });

    expect(wire).toMatchObject({ outcome: 'rejected', reason: 'out_of_scope' });
    expect(JSON.stringify(wire)).not.toContain('/home/user');
    expectValid(compileSchema(rejectedSchema), wire);
  });

  it('renders a refused role with its fixed refusal code', () => {
    const wire = toCaptureRoleWire(OPERATION, LINEAGE, { kind: 'refused', reason: 'slot_unavailable' });

    expect(wire).toMatchObject({ outcome: 'refused', reason: 'slot_unavailable' });
    expectValid(compileSchema(refusedSchema), wire);
  });

  it('renders an unavailable reviewer with its reason code', () => {
    const wire = toCaptureRoleWire(OPERATION, LINEAGE, { kind: 'unavailable', reason: 'timeout' });

    expect(wire).toMatchObject({ outcome: 'unavailable', reason: 'timeout' });
    expectValid(compileSchema(unavailableSchema), wire);
  });
});
