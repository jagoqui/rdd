import { RECORD_STATUSES } from '#review-capture/domain/capture-record/capture-record.constants.ts';
import { compileSchema, LINEAGE, sha } from '#review-capture/domain/capture-wire/__test__/capture-wire.fixture.ts';
import {
  CAPTURE_OPERATION_IDS,
  CAPTURE_WIRE_REFUSALS,
  CAPTURE_WIRE_REJECTIONS,
} from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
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

const operations = Object.values(CAPTURE_OPERATION_IDS);
const recordFields = { state: 'reviewing', phase_revision: sha('b'), store_revision: sha('a') };

const recorded = (fields: Record<string, unknown>): Record<string, unknown> => ({
  schema: 'rdd.review-capture-recorded/v1',
  lineage_id: LINEAGE,
  ...fields,
});

describe('capture wire schemas stay in step with the domain constants', () => {
  it('lists every operation, status, refusal and rejection code the domain can produce', () => {
    expect(recordedSchema.properties.operation.enum).toEqual(operations);
    expect(recordedSchema.properties.state.enum).toEqual(RECORD_STATUSES);
    expect(refusedSchema.properties.operation.enum).toEqual(operations);
    expect(refusedSchema.properties.reason.enum).toEqual(CAPTURE_WIRE_REFUSALS);
    expect(rejectedSchema.properties.reason.enum).toEqual(CAPTURE_WIRE_REJECTIONS);
  });
});

describe('recorded wire schema', () => {
  const validate = compileSchema(recordedSchema);

  it.each([
    ['captured lens', { operation: 'review/capture-result', outcome: 'captured', ...recordFields }],
    ['planned', { operation: 'review/capture-correction-plan', outcome: 'planned', ...recordFields }],
    ['declared', { operation: 'review/capture-unachievable', outcome: 'declared', ...recordFields }],
    ['unchanged', { operation: 'review/capture-unachievable', outcome: 'unchanged' }],
    ['withdrawn nothing', { operation: 'review/capture-unachievable', outcome: 'withdrawn', removed: false }],
    [
      'withdrawn slot',
      { operation: 'review/capture-unachievable', outcome: 'withdrawn', removed: true, ...recordFields },
    ],
    [
      'inconclusive',
      { operation: 'review/capture-validation', outcome: 'inconclusive', validator_attempts: 2, ...recordFields },
    ],
  ])('accepts %s', (_name, fields) => {
    expect(validate(recorded(fields)), JSON.stringify(validate.errors)).toBe(true);
  });

  it.each([
    ['a captured wire without the record fields', { operation: 'review/capture-result', outcome: 'captured' }],
    [
      'a plan reported by a lens operation',
      { operation: 'review/capture-result', outcome: 'planned', ...recordFields },
    ],
    [
      'a capture reported by the unachievable operation',
      { operation: 'review/capture-unachievable', outcome: 'captured', ...recordFields },
    ],
    [
      'an inconclusive wire without attempts',
      { operation: 'review/capture-validation', outcome: 'inconclusive', ...recordFields },
    ],
    ['a withdrawn wire without removed', { operation: 'review/capture-unachievable', outcome: 'withdrawn' }],
    [
      'a removed slot without the record fields',
      { operation: 'review/capture-unachievable', outcome: 'withdrawn', removed: true },
    ],
    [
      'a declared wire from the lens operation',
      { operation: 'review/capture-result', outcome: 'declared', ...recordFields },
    ],
    ['an unknown extra field', { operation: 'review/capture-result', outcome: 'captured', ...recordFields, x: 1 }],
  ])('rejects %s', (_name, fields) => {
    expect(validate(recorded(fields))).toBe(false);
  });
});

describe('rejected wire schema', () => {
  const validate = compileSchema(rejectedSchema);
  const wire = { schema: 'rdd.review-capture-rejected/v1', operation: 'review/capture-result', lineage_id: LINEAGE };

  it('accepts a rejection with a fixed reason and nothing else', () => {
    expect(validate({ ...wire, outcome: 'rejected', reason: 'malformed' })).toBe(true);
  });

  it.each([
    ['free text', { reason: 'the reviewer said so' }],
    ['a detail field', { reason: 'malformed', detail: 'text' }],
    ['the unachievable operation', { reason: 'malformed', operation: 'review/capture-unachievable' }],
  ])('rejects %s', (_name, extra) => {
    expect(validate({ ...wire, outcome: 'rejected', ...extra })).toBe(false);
  });
});

describe('refused wire schema', () => {
  const validate = compileSchema(refusedSchema);

  it('rejects a reason outside the fixed codes', () => {
    expect(
      validate({
        schema: 'rdd.review-capture-refused/v1',
        operation: 'review/capture-result',
        lineage_id: LINEAGE,
        outcome: 'refused',
        reason: '/home/user/secret',
      }),
    ).toBe(false);
  });
});

describe('unavailable wire schema', () => {
  const validate = compileSchema(unavailableSchema);
  const wire = {
    schema: 'rdd.review-capture-unavailable/v1',
    operation: 'review/capture-validation',
    lineage_id: LINEAGE,
    outcome: 'unavailable',
  };

  it('accepts a snake case code', () => {
    expect(validate({ ...wire, reason: 'rate_limited' })).toBe(true);
  });

  it.each(['/home/user/file', 'Has Spaces', ''])('rejects the free text %j', (reason) => {
    expect(validate({ ...wire, reason })).toBe(false);
  });
});
