import { canonicalJson } from '#review-capture/domain/role-prompt/canonical-json/canonical-json.ts';
import { digestText } from '#review-capture/domain/role-prompt/digest-text/digest-text.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';

vi.mock('#review-capture/domain/role-prompt/canonical-json/canonical-json.ts');
vi.mock('#review-capture/domain/role-prompt/digest-text/digest-text.ts');

describe('hashRoleRequest', () => {
  it('digests the domain tag, a NUL byte and the canonical JSON of the value', () => {
    vi.mocked(canonicalJson).mockReturnValue('{"a":1}');
    vi.mocked(digestText).mockReturnValue(`sha256:${'1'.repeat(64)}`);

    const hash = hashRoleRequest('rdd.test/v1', { a: 1 });

    expect(canonicalJson).toHaveBeenCalledWith({ a: 1 });
    expect(digestText).toHaveBeenCalledWith('rdd.test/v1\0{"a":1}');
    expect(hash).toBe(`sha256:${'1'.repeat(64)}`);
  });
});
