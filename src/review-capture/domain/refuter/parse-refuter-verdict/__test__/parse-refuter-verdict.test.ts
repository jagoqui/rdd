import { parseRefuterVerdict } from '#review-capture/domain/refuter/parse-refuter-verdict/parse-refuter-verdict.ts';
import { FINDING_ID_KEY, OUTCOME_KEY, PROOF_REFS_KEY } from '#review-capture/domain/refuter/refuter.constants.ts';
import { readProofRefs } from '#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts';

vi.mock('#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts');

const valid = { [FINDING_ID_KEY]: ' R3-001 ', [OUTCOME_KEY]: 'refuted', [PROOF_REFS_KEY]: ['a:1'] };

describe('parseRefuterVerdict', () => {
  beforeEach(() => {
    vi.mocked(readProofRefs).mockReturnValue(['a:1']);
  });

  it('parses a verdict with the finding id trimmed and the proof refs read', () => {
    expect(parseRefuterVerdict(valid)).toEqual({
      kind: 'parsed',
      verdict: { findingId: 'R3-001', outcome: 'refuted', proofRefs: ['a:1'] },
    });
    expect(readProofRefs).toHaveBeenCalledWith(['a:1']);
  });

  it.each(['corroborated', 'refuted', 'inconclusive'])('accepts the outcome %s', (outcome) => {
    expect(parseRefuterVerdict({ ...valid, [OUTCOME_KEY]: outcome }).kind).toBe('parsed');
  });

  it.each([null, 'text', [], 3])('refuses %j as malformed', (value) => {
    expect(parseRefuterVerdict(value)).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });

  it('refuses an extra field', () => {
    expect(parseRefuterVerdict({ ...valid, note: 'x' })).toMatchObject({ kind: 'rejected', reason: 'unknown_field' });
  });

  it.each([undefined, 7, '   '])('refuses the finding id %j', (findingId) => {
    expect(parseRefuterVerdict({ ...valid, [FINDING_ID_KEY]: findingId })).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
    });
  });

  it.each([undefined, 'confirmed', 'REFUTED', 1])('refuses the outcome %j', (outcome) => {
    expect(parseRefuterVerdict({ ...valid, [OUTCOME_KEY]: outcome })).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
    });
  });

  it('refuses proof refs that are not concrete', () => {
    vi.mocked(readProofRefs).mockReturnValue(undefined);

    expect(parseRefuterVerdict(valid)).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });
});
