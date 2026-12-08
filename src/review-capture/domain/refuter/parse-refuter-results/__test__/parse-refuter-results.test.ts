import { createRefuterRequest, REQUEST_HASH } from '#review-capture/domain/refuter/__test__/refuter.fixture.ts';
import { checkRefuterCoverage } from '#review-capture/domain/refuter/check-refuter-coverage/check-refuter-coverage.ts';
import { parseRefuterResults } from '#review-capture/domain/refuter/parse-refuter-results/parse-refuter-results.ts';
import { parseRefuterVerdict } from '#review-capture/domain/refuter/parse-refuter-verdict/parse-refuter-verdict.ts';
import { REFUTER_REQUEST_HASH_KEY, RESULTS_KEY } from '#review-capture/domain/refuter/refuter.constants.ts';

vi.mock('#review-capture/domain/refuter/parse-refuter-verdict/parse-refuter-verdict.ts');
vi.mock('#review-capture/domain/refuter/check-refuter-coverage/check-refuter-coverage.ts');

const request = createRefuterRequest();
const verdict = (findingId: string) => ({ findingId, outcome: 'refuted', proofRefs: ['a:1'] }) as const;
const answer = (overrides: Record<string, unknown> = {}) => ({
  [REFUTER_REQUEST_HASH_KEY]: REQUEST_HASH,
  [RESULTS_KEY]: [{ n: 1 }, { n: 2 }],
  ...overrides,
});

describe('parseRefuterResults', () => {
  beforeEach(() => {
    vi.mocked(parseRefuterVerdict)
      .mockReturnValueOnce({ kind: 'parsed', verdict: verdict('R3-002') })
      .mockReturnValueOnce({ kind: 'parsed', verdict: verdict('R3-001') });
    vi.mocked(checkRefuterCoverage).mockReturnValue(undefined);
  });

  it('parses every result and checks coverage against the issued claims', () => {
    const parsed = parseRefuterResults(answer(), request);

    expect(parseRefuterVerdict).toHaveBeenCalledWith({ n: 1 });
    expect(parseRefuterVerdict).toHaveBeenCalledWith({ n: 2 });
    expect(checkRefuterCoverage).toHaveBeenCalledWith([verdict('R3-002'), verdict('R3-001')], ['R3-001', 'R3-002']);
    expect(parsed).toEqual({ kind: 'parsed', verdicts: [verdict('R3-002'), verdict('R3-001')] });
  });

  it('refuses a field outside the result contract', () => {
    expect(parseRefuterResults(answer({ extra: 1 }), request)).toMatchObject({
      kind: 'rejected',
      reason: 'unknown_field',
    });
  });

  it.each([undefined, 7, null])('refuses a hash of %j as malformed', (hash) => {
    expect(parseRefuterResults(answer({ [REFUTER_REQUEST_HASH_KEY]: hash }), request)).toMatchObject({
      kind: 'rejected',
      reason: 'malformed',
    });
  });

  it('refuses a hash that is not the request hash', () => {
    expect(
      parseRefuterResults(answer({ [REFUTER_REQUEST_HASH_KEY]: `sha256:${'0'.repeat(64)}` }), request),
    ).toMatchObject({
      kind: 'rejected',
      reason: 'binding_mismatch',
    });
  });

  it.each([undefined, null, 'x', {}])('refuses results of %j as malformed', (results) => {
    expect(parseRefuterResults(answer({ results }), request)).toMatchObject({ kind: 'rejected', reason: 'malformed' });
  });

  it('returns the first verdict rejection', () => {
    vi.mocked(parseRefuterVerdict).mockReset();
    vi.mocked(parseRefuterVerdict).mockReturnValue({ kind: 'rejected', reason: 'unknown_field', detail: 'bad' });

    expect(parseRefuterResults(answer(), request)).toEqual({
      kind: 'rejected',
      reason: 'unknown_field',
      detail: 'bad',
    });
    expect(parseRefuterVerdict).toHaveBeenCalledTimes(1);
  });

  it('returns the coverage rejection', () => {
    const rejection = { kind: 'rejected', reason: 'coverage', detail: 'missing' } as const;
    vi.mocked(checkRefuterCoverage).mockReturnValue(rejection);

    expect(parseRefuterResults(answer(), request)).toEqual(rejection);
  });
});
