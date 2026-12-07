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
import unavailableSchema from '#review-capture/domain/capture-wire/rdd-review-capture-unavailable.schema.json' with {
  type: 'json',
};
import { toCaptureValidationWire } from '#review-capture/domain/capture-wire/to-capture-validation-wire/to-capture-validation-wire.ts';

describe('toCaptureValidationWire', () => {
  it('renders a settled validation as the recorded wire', () => {
    const wire = toCaptureValidationWire(LINEAGE, {
      kind: 'captured',
      record: createWireRecord({ status: 'approved' }),
    });

    expect(wire).toMatchObject({ operation: 'review/capture-validation', outcome: 'captured', state: 'approved' });
    expectValid(compileSchema(recordedSchema), wire);
  });

  it('renders an inconclusive attempt with the attempts used and never the reviewer reason', () => {
    const record = createWireRecord({
      status: 'correction_required',
      capture: {
        phaseEpoch: 1,
        admittedRoles: [],
        fixFindingIds: [],
        validatorAttempts: ['sha256:one', 'sha256:two'],
        unachievable: [],
      },
    });

    const outcome = { kind: 'inconclusive' as const, record, reason: 'could not read /home/user/secret.ts' };

    const wire = toCaptureValidationWire(LINEAGE, outcome);

    expect(wire).toMatchObject({ outcome: 'inconclusive', validator_attempts: 2, state: 'correction_required' });
    expect(JSON.stringify(wire)).not.toContain('secret');
    expectValid(compileSchema(recordedSchema), wire);
  });

  it('renders a rejected validator result with its fixed reason', () => {
    const wire = toCaptureValidationWire(LINEAGE, {
      kind: 'rejected',
      rejection: { kind: 'rejected', reason: 'malformed', detail: 'the validator output is malformed' },
    });

    expect(wire).toMatchObject({ outcome: 'rejected', reason: 'malformed' });
    expectValid(compileSchema(rejectedSchema), wire);
  });

  it.each(['validator_attempts_exhausted', 'empty_correction'] as const)('renders the refusal %s', (reason) => {
    const wire = toCaptureValidationWire(LINEAGE, { kind: 'refused', reason });

    expect(wire).toMatchObject({ operation: 'review/capture-validation', outcome: 'refused', reason });
    expectValid(compileSchema(refusedSchema), wire);
  });

  it('renders an unavailable validator with its reason code', () => {
    const wire = toCaptureValidationWire(LINEAGE, { kind: 'unavailable', reason: 'fix_diff_base_mismatch' });

    expect(wire).toMatchObject({ outcome: 'unavailable', reason: 'fix_diff_base_mismatch' });
    expectValid(compileSchema(unavailableSchema), wire);
  });
});
