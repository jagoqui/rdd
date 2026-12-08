import { readFileSync } from 'node:fs';

import { compileSchema, expectValid, sha } from '#review-capture/domain/capture-wire/__test__/capture-wire.fixture.ts';
import schema from '#review-capture/domain/capture-wire/rdd-review-capture-result-dry-run.schema.json' with {
  type: 'json',
};
import { toCaptureResultDryRunWire } from '#review-capture/domain/capture-wire/to-capture-result-dry-run-wire/to-capture-result-dry-run-wire.ts';

const validate = compileSchema(schema);
const REFERENCE_FIXTURE = '.agents/reference/contracts/v2/fixtures/capture-result-dry-run.fixture.json';

describe('toCaptureResultDryRunWire', () => {
  it('renders the accepted admission with the reference field names', () => {
    const wire = toCaptureResultDryRunWire({
      lineage: 'review-example',
      lens: 'reliability',
      order: 0,
      subjectHash: sha('1'),
    });

    expect(wire).toEqual({
      schema: 'rdd.review-capture-result-dry-run/v1',
      operation: 'review/capture-result',
      validation: 'accepted',
      lineage_id: 'review-example',
      lens: 'reliability',
      selected_order: 0,
      subject_hash: sha('1'),
      admission_decision: 'completed',
    });
    expectValid(validate, wire);
  });

  it('accepts the reference fixture and renders the same shape', () => {
    const fixture: unknown = JSON.parse(readFileSync(REFERENCE_FIXTURE, 'utf8'));

    expectValid(validate, fixture);
  });

  it('rejects an order outside the four lens slots', () => {
    const wire = toCaptureResultDryRunWire({
      lineage: 'review-example',
      lens: 'risk',
      order: 4,
      subjectHash: sha('1'),
    });

    expect(validate(wire)).toBe(false);
  });
});
