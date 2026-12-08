import { Ajv2020 } from 'ajv/dist/2020.js';
import { createRefuterRequest, REQUEST_HASH } from '#review-capture/domain/refuter/__test__/refuter.fixture.ts';
import { admitRefuterResult } from '#review-capture/domain/refuter/admit-refuter-result/admit-refuter-result.ts';
import schema from '#review-capture/domain/refuter/rdd-review-refuter-result.schema.json' with { type: 'json' };
import {
  FINDING_ID_KEY,
  OUTCOME_KEY,
  PROOF_REFS_KEY,
  REFUTER_REQUEST_HASH_KEY,
  RESULTS_KEY,
} from '#review-capture/domain/refuter/refuter.constants.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const request = createRefuterRequest();
const result = (overrides: Record<string, unknown> = {}, verdict: Record<string, unknown> = {}) =>
  JSON.stringify({
    [REFUTER_REQUEST_HASH_KEY]: REQUEST_HASH,
    [RESULTS_KEY]: [
      {
        [FINDING_ID_KEY]: 'R3-001',
        [OUTCOME_KEY]: 'refuted',
        [PROOF_REFS_KEY]: ['src/a.ts:3 baseline fails too'],
        ...verdict,
      },
      { [FINDING_ID_KEY]: 'R3-002', [OUTCOME_KEY]: 'inconclusive', [PROOF_REFS_KEY]: ['src/b.ts:9 cannot decide'] },
    ],
    ...overrides,
  });

describe('rdd refuter result schema', () => {
  it('identifies itself under the rdd.local namespace', () => {
    expect(schema.$id).toBe('https://rdd.local/schema/review/refuter/v1.json');
  });

  it('validates its own examples', () => {
    for (const example of schema.examples) {
      expect(validate(example), JSON.stringify(validate.errors)).toBe(true);
    }
  });

  it('agrees with admission on a valid answer', () => {
    expect(validate(JSON.parse(result()))).toBe(true);
    expect(admitRefuterResult({ raw: result(), request }).kind).toBe('admitted');
  });

  it.each([
    ['a missing request hash', { [REFUTER_REQUEST_HASH_KEY]: undefined }, {}],
    ['a malformed request hash', { [REFUTER_REQUEST_HASH_KEY]: 'sha256:short' }, {}],
    ['a missing results list', { [RESULTS_KEY]: undefined }, {}],
    ['an extra top-level field', { note: 'x' }, {}],
    ['an unknown outcome', {}, { [OUTCOME_KEY]: 'confirmed' }],
    ['empty proof refs', {}, { [PROOF_REFS_KEY]: [] }],
    ['a blank proof ref', {}, { [PROOF_REFS_KEY]: ['   '] }],
    ['an extra result field', {}, { note: 'x' }],
    ['a missing finding id', {}, { [FINDING_ID_KEY]: undefined }],
  ])('rejects %s in the schema and in admission', (_name, topLevel, verdict) => {
    const raw = result(topLevel, verdict);

    expect(validate(JSON.parse(raw))).toBe(false);
    expect(admitRefuterResult({ raw, request }).kind).toBe('rejected');
  });
});
