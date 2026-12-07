import { Ajv2020 } from 'ajv/dist/2020.js';
import {
  createValidatorRequest,
  createValidatorResult,
} from '#review-capture/domain/validator/__test__/validator.fixture.ts';
import { admitValidatorResult } from '#review-capture/domain/validator/admit-validator-result/admit-validator-result.ts';
import schema from '#review-capture/domain/validator/rdd-review-validator-result.schema.json' with { type: 'json' };
import {
  CLAIM_KEY,
  CORRECTION_REGRESSION_KEY,
  EVIDENCE_KEY,
  FOLLOW_UPS_KEY,
  INSPECTION_KEY,
  LOCATION_KEY,
  OBSERVATION_KEY,
  ORIGINAL_CRITERIA_KEY,
  PASSED_KEY,
  PROOF_REFS_KEY,
  REASON_KEY,
  REGRESSIONS_KEY,
  STATUS_KEY,
  TARGETED_VALIDATION_REQUEST_HASH_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const request = createValidatorRequest();
const regression = {
  [LOCATION_KEY]: 'src/a.ts:12',
  [CLAIM_KEY]: 'the guard is gone',
  [PROOF_REFS_KEY]: ['src/a.ts:12'],
};
const passing = { [PASSED_KEY]: true, [EVIDENCE_KEY]: ['src/a.ts:12 holds'] };
const failing = { [PASSED_KEY]: false, [EVIDENCE_KEY]: ['src/a.ts:12 broke'], [REGRESSIONS_KEY]: [regression] };
const unavailable = {
  [PASSED_KEY]: false,
  [EVIDENCE_KEY]: ['could not read'],
  [INSPECTION_KEY]: { [STATUS_KEY]: 'unavailable', [REASON_KEY]: 'the hunks were cut' },
};
const raw = (overrides: Record<string, unknown>): string => JSON.stringify(createValidatorResult(overrides));

describe('rdd validator result schema', () => {
  it('identifies itself under the rdd.local namespace', () => {
    expect(schema.$id).toBe('https://rdd.local/schema/review/validator/v1.json');
  });

  it('validates its own examples', () => {
    for (const example of schema.examples) {
      expect(validate(example), JSON.stringify(validate.errors)).toBe(true);
    }
  });

  it.each([
    ['both checks passed', {}, 'verdict'],
    ['a failed original check', { [ORIGINAL_CRITERIA_KEY]: failing }, 'verdict'],
    ['a failed regression check naming its regression', { [CORRECTION_REGRESSION_KEY]: failing }, 'verdict'],
    ['an unavailable inspection', { [ORIGINAL_CRITERIA_KEY]: unavailable }, 'inconclusive'],
    [
      'an explicit completed inspection',
      { [ORIGINAL_CRITERIA_KEY]: { ...passing, [INSPECTION_KEY]: { [STATUS_KEY]: 'completed' } } },
      'verdict',
    ],
    [
      'a follow-up',
      { [FOLLOW_UPS_KEY]: [{ [OBSERVATION_KEY]: 'a leftover todo', [PROOF_REFS_KEY]: ['src/a.ts:4'] }] },
      'verdict',
    ],
  ])('agrees with admission on %s', (_name, overrides, kind) => {
    expect(validate(JSON.parse(raw(overrides))), JSON.stringify(validate.errors)).toBe(true);
    expect(admitValidatorResult({ raw: raw(overrides), request }).kind).toBe(kind);
  });

  it.each([
    ['a missing request hash', { [TARGETED_VALIDATION_REQUEST_HASH_KEY]: undefined }],
    ['a malformed request hash', { [TARGETED_VALIDATION_REQUEST_HASH_KEY]: 'sha256:short' }],
    ['a missing follow_ups', { [FOLLOW_UPS_KEY]: undefined }],
    ['a non-boolean passed', { [ORIGINAL_CRITERIA_KEY]: { ...passing, [PASSED_KEY]: 'yes' } }],
    ['empty evidence', { [ORIGINAL_CRITERIA_KEY]: { ...passing, [EVIDENCE_KEY]: [] } }],
    [
      'an unknown inspection status',
      { [ORIGINAL_CRITERIA_KEY]: { ...passing, [INSPECTION_KEY]: { [STATUS_KEY]: 'partial' } } },
    ],
    [
      'an unavailable inspection without a reason',
      { [ORIGINAL_CRITERIA_KEY]: { ...passing, [INSPECTION_KEY]: { [STATUS_KEY]: 'unavailable' } } },
    ],
    [
      'a failed regression check without regressions',
      { [CORRECTION_REGRESSION_KEY]: { [PASSED_KEY]: false, [EVIDENCE_KEY]: ['broke'] } },
    ],
    [
      'a failed regression check with an empty regressions list',
      { [CORRECTION_REGRESSION_KEY]: { [PASSED_KEY]: false, [EVIDENCE_KEY]: ['broke'], [REGRESSIONS_KEY]: [] } },
    ],
    [
      'a regression with a bad location',
      {
        [CORRECTION_REGRESSION_KEY]: { ...failing, [REGRESSIONS_KEY]: [{ ...regression, [LOCATION_KEY]: 'src/a.ts' }] },
      },
    ],
    ['an extra check field', { [ORIGINAL_CRITERIA_KEY]: { ...passing, note: 'x' } }],
    ['a follow-up without proof refs', { [FOLLOW_UPS_KEY]: [{ [OBSERVATION_KEY]: 'x', [PROOF_REFS_KEY]: [] }] }],
  ])('rejects %s in the schema and in admission', (_name, overrides) => {
    expect(validate(JSON.parse(raw(overrides)))).toBe(false);
    expect(admitValidatorResult({ raw: raw(overrides), request }).kind).toBe('rejected');
  });

  it('keeps top-level metadata a provider adds out of admission, as the reference does', () => {
    expect(validate(JSON.parse(raw({ note: 'x' })))).toBe(false);
    expect(admitValidatorResult({ raw: raw({ note: 'x' }), request }).kind).toBe('verdict');
  });
});
