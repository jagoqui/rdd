import {
  compileSchema,
  expectValid,
  LINEAGE,
} from '#review-capture/domain/capture-wire/__test__/capture-wire.fixture.ts';
import { UNAVAILABLE_REASON_FALLBACK } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import schema from '#review-capture/domain/capture-wire/rdd-review-capture-unavailable.schema.json' with {
  type: 'json',
};
import { toUnavailableWire } from '#review-capture/domain/capture-wire/to-unavailable-wire/to-unavailable-wire.ts';

const validate = compileSchema(schema);

describe('toUnavailableWire', () => {
  it('keeps a fixed snake case reason code', () => {
    const wire = toUnavailableWire('review/capture-result', LINEAGE, 'rate_limited');

    expect(wire).toEqual({
      schema: 'rdd.review-capture-unavailable/v1',
      operation: 'review/capture-result',
      lineage_id: LINEAGE,
      outcome: 'unavailable',
      reason: 'rate_limited',
    });
    expectValid(validate, wire);
  });

  it.each([
    ['a filesystem path', '/home/user/project/file.ts'],
    ['free text', 'Provider said: key sk-123 is invalid'],
    ['an empty text', ''],
    ['an over long code', `a${'b'.repeat(64)}`],
  ])('replaces %s with the fallback code', (_name, reason) => {
    const wire = toUnavailableWire('review/capture-refuter', LINEAGE, reason);

    expect(wire.reason).toBe(UNAVAILABLE_REASON_FALLBACK);
    expectValid(validate, wire);
  });
});
