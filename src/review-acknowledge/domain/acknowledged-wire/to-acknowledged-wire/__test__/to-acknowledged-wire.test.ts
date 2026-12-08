import { Ajv2020 } from 'ajv/dist/2020.js';
import schema from '#review-acknowledge/domain/acknowledged-wire/rdd-review-acknowledged.schema.json' with {
  type: 'json',
};
import { toAcknowledgedWire } from '#review-acknowledge/domain/acknowledged-wire/to-acknowledged-wire/to-acknowledged-wire.ts';
import { createApprovedState } from '#review-acknowledge/domain/approved-authority/approved-authority.mock.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const REVISION = `sha256:${'b'.repeat(64)}`;

describe('toAcknowledgedWire', () => {
  it('reports the burned authority with the consumed revision and the reviewed target', () => {
    const state = createApprovedState();

    const wire = toAcknowledgedWire({ revision: REVISION, state });

    expect(wire).toEqual({
      schema: 'rdd.review-acknowledged/v1',
      operation: 'review/acknowledge-approved',
      action: 'acknowledged',
      lineage_id: state.lineage,
      target_identity: state.target.identity,
      consumed_revision: REVISION,
      authority: 'burned',
    });
    expect(validate(wire), JSON.stringify(validate.errors)).toBe(true);
  });

  it('rejects an envelope with an extra field, as the schema is closed', () => {
    expect(validate({ extra: true })).toBe(false);
  });
});
