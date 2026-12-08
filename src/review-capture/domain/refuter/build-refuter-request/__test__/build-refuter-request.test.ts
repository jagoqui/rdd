import { buildRefuterRequest } from '#review-capture/domain/refuter/build-refuter-request/build-refuter-request.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';

vi.mock('#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts');

const binding = { lineage: 'review-0123456789abcdef', revision: 'sha256:r', targetIdentity: 'sha256:t' };
const claim = (id: string, proof = 'src/a.ts:1 proof', text = 'a claim') => ({ id, proof, claim: text });

describe('buildRefuterRequest', () => {
  beforeEach(() => {
    vi.mocked(hashRoleRequest).mockReturnValue('sha256:hash');
  });

  it('builds one request with the claims trimmed and sorted by finding id and a domain-tagged hash', () => {
    const result = buildRefuterRequest({
      binding,
      claims: [claim(' R3-002 ', ' proof two ', ' text '), claim('R1-001'), claim('R2-001'), claim('R0-001')],
    });

    const sorted = [
      { id: 'R0-001', proof: 'src/a.ts:1 proof', claim: 'a claim' },
      { id: 'R1-001', proof: 'src/a.ts:1 proof', claim: 'a claim' },
      { id: 'R2-001', proof: 'src/a.ts:1 proof', claim: 'a claim' },
      { id: 'R3-002', proof: 'proof two', claim: 'text' },
    ];
    expect(hashRoleRequest).toHaveBeenCalledWith('rdd.review-refuter-request/v1', {
      schema: 'rdd.review-refuter-request/v1',
      binding,
      claims: sorted,
    });
    expect(result).toEqual({
      kind: 'built',
      request: { schema: 'rdd.review-refuter-request/v1', requestHash: 'sha256:hash', binding, claims: sorted },
    });
  });

  it('refuses an empty batch', () => {
    expect(buildRefuterRequest({ binding, claims: [] })).toEqual({ kind: 'rejected', reason: 'no_claims' });
  });

  it.each([
    ['a blank id', claim('  ')],
    ['a placeholder proof', claim('R1-001', 'n/a')],
    ['a blank claim', claim('R1-001', 'proof', '   ')],
  ])('refuses %s', (_name, bad) => {
    expect(buildRefuterRequest({ binding, claims: [claim('R2-001'), bad] })).toEqual({
      kind: 'rejected',
      reason: 'invalid_claim',
    });
  });

  it('refuses two claims for the same finding', () => {
    expect(buildRefuterRequest({ binding, claims: [claim('R1-001'), claim(' R1-001')] })).toEqual({
      kind: 'rejected',
      reason: 'duplicate_claim',
    });
  });
});
