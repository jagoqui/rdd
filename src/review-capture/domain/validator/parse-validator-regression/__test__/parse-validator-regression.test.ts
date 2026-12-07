import { readProofRefs } from '#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts';
import { parseValidatorRegression } from '#review-capture/domain/validator/parse-validator-regression/parse-validator-regression.ts';
import {
  CLAIM_KEY,
  ID_KEY,
  LOCATION_KEY,
  PROOF_REFS_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';

vi.mock('#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts');

const valid = { [LOCATION_KEY]: 'src/a.ts:12', [CLAIM_KEY]: ' the guard is gone ', [PROOF_REFS_KEY]: ['src/a.ts:12'] };

describe('parseValidatorRegression', () => {
  beforeEach(() => {
    vi.mocked(readProofRefs).mockReturnValue(['src/a.ts:12']);
  });

  it('parses a regression with its location, claim and proof refs', () => {
    expect(parseValidatorRegression(valid)).toEqual({
      kind: 'parsed',
      regression: { location: 'src/a.ts:12', claim: 'the guard is gone', proofRefs: ['src/a.ts:12'] },
    });
  });

  it('keeps an explicit id and accepts an inclusive span', () => {
    expect(parseValidatorRegression({ ...valid, [ID_KEY]: 'V-1', [LOCATION_KEY]: 'src/a.ts:3-9' })).toMatchObject({
      kind: 'parsed',
      regression: { id: 'V-1', location: 'src/a.ts:3-9' },
    });
  });

  it.each([null, 'x', [], 2])('refuses %j as not an object', (value) => {
    expect(parseValidatorRegression(value)).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });

  it('refuses an extra field', () => {
    expect(parseValidatorRegression({ ...valid, note: 1 })).toMatchObject({
      kind: 'rejected',
      reason: 'unknown_field',
    });
  });

  it.each([undefined, '', 'src/a.ts', 'src/a.ts:0', 'src/a.ts:3-', 4])('refuses the location %j', (location) => {
    expect(parseValidatorRegression({ ...valid, [LOCATION_KEY]: location })).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
    });
  });

  it.each([undefined, '   ', 1])('refuses the claim %j', (claim) => {
    expect(parseValidatorRegression({ ...valid, [CLAIM_KEY]: claim })).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
    });
  });

  it('refuses an id that is not text', () => {
    expect(parseValidatorRegression({ ...valid, [ID_KEY]: 4 })).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
    });
  });

  it('refuses proof refs that are not concrete', () => {
    vi.mocked(readProofRefs).mockReturnValue(undefined);

    expect(parseValidatorRegression(valid)).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });
});
