import { createRefuterRequest, REQUEST_HASH } from '#review-capture/domain/refuter/__test__/refuter.fixture.ts';
import { admitRefuterResult } from '#review-capture/domain/refuter/admit-refuter-result/admit-refuter-result.ts';
import { parseRefuterResults } from '#review-capture/domain/refuter/parse-refuter-results/parse-refuter-results.ts';
import { digestText } from '#review-capture/domain/role-prompt/digest-text/digest-text.ts';
import { extractSingleJsonObject } from '#review-capture/domain/role-prompt/extract-single-json-object/extract-single-json-object.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';

vi.mock('#review-capture/domain/role-prompt/extract-single-json-object/extract-single-json-object.ts');
vi.mock('#review-capture/domain/refuter/parse-refuter-results/parse-refuter-results.ts');
vi.mock('#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts');
vi.mock('#review-capture/domain/role-prompt/digest-text/digest-text.ts');

const request = createRefuterRequest();
const NOTE = 'probe unavailable on llm-api';

describe('admitRefuterResult', () => {
  beforeEach(() => {
    vi.mocked(extractSingleJsonObject).mockReturnValue({ kind: 'extracted', value: { any: 1 } });
    vi.mocked(parseRefuterResults).mockReturnValue({
      kind: 'parsed',
      verdicts: [
        { findingId: 'R3-002', outcome: 'corroborated', proofRefs: ['b:1'] },
        { findingId: 'R3-001', outcome: 'refuted', proofRefs: ['a:1', NOTE] },
      ],
    });
    vi.mocked(hashRoleRequest).mockReturnValue('sha256:result');
    vi.mocked(digestText).mockReturnValue('sha256:artifact');
  });

  it('admits the verdicts sorted by finding id with the probe note appended exactly once to every result', () => {
    const decision = admitRefuterResult({ raw: 'RAW', request });

    const verdicts = [
      { findingId: 'R3-001', outcome: 'refuted', proofRefs: ['a:1', NOTE] },
      { findingId: 'R3-002', outcome: 'corroborated', proofRefs: ['b:1', NOTE] },
    ];
    expect(extractSingleJsonObject).toHaveBeenCalledWith('RAW');
    expect(parseRefuterResults).toHaveBeenCalledWith({ any: 1 }, request);
    expect(hashRoleRequest).toHaveBeenCalledWith('rdd.review-refuter-result/v1', {
      requestHash: REQUEST_HASH,
      results: verdicts,
    });
    expect(digestText).toHaveBeenCalledWith('RAW');
    expect(decision).toEqual({
      kind: 'admitted',
      verdicts,
      role: {
        role: 'refuter',
        order: 0,
        subjectHash: REQUEST_HASH,
        artifactDigest: 'sha256:artifact',
        resultHash: 'sha256:result',
        value: { requestHash: REQUEST_HASH, results: verdicts },
      },
    });
  });

  it.each(['incomplete', 'ambiguous', 'oversized'] as const)('rejects a %s payload', (reason) => {
    vi.mocked(extractSingleJsonObject).mockReturnValue({ kind: 'rejected', reason });

    expect(admitRefuterResult({ raw: 'RAW', request })).toEqual({
      kind: 'rejected',
      reason,
      detail: expect.any(String),
    });
    expect(parseRefuterResults).not.toHaveBeenCalled();
  });

  it('passes a parse rejection through without admitting anything', () => {
    vi.mocked(parseRefuterResults).mockReturnValue({ kind: 'rejected', reason: 'coverage', detail: 'missing R3-002' });

    expect(admitRefuterResult({ raw: 'RAW', request })).toEqual({
      kind: 'rejected',
      reason: 'coverage',
      detail: 'missing R3-002',
    });
    expect(hashRoleRequest).not.toHaveBeenCalled();
  });
});
