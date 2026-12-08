import { readProofRefs } from '#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts';
import { parseValidatorFollowUp } from '#review-capture/domain/validator/parse-validator-follow-up/parse-validator-follow-up.ts';
import { OBSERVATION_KEY, PROOF_REFS_KEY } from '#review-capture/domain/validator/validator.constants.ts';

vi.mock('#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts');

const valid = { [OBSERVATION_KEY]: ' a leftover todo ', [PROOF_REFS_KEY]: ['src/a.ts:4'] };

describe('parseValidatorFollowUp', () => {
  beforeEach(() => {
    vi.mocked(readProofRefs).mockReturnValue(['src/a.ts:4']);
  });

  it('parses a follow-up with its observation and proof refs', () => {
    expect(parseValidatorFollowUp(valid)).toEqual({
      kind: 'parsed',
      followUp: { observation: 'a leftover todo', proofRefs: ['src/a.ts:4'] },
    });
  });

  it.each([null, 'x', [], 2])('refuses %j as not an object', (value) => {
    expect(parseValidatorFollowUp(value)).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });

  it('refuses an extra field', () => {
    expect(parseValidatorFollowUp({ ...valid, note: 1 })).toMatchObject({ kind: 'rejected', reason: 'unknown_field' });
  });

  it.each([undefined, '  ', 3])('refuses the observation %j', (observation) => {
    expect(parseValidatorFollowUp({ ...valid, [OBSERVATION_KEY]: observation })).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
    });
  });

  it('refuses proof refs that are not concrete', () => {
    vi.mocked(readProofRefs).mockReturnValue(undefined);

    expect(parseValidatorFollowUp(valid)).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });
});
