import { createFixFinding } from '#review-capture/domain/correction-plan/__test__/correction-plan.fixture.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';
import { canonicalizeValidatorParts } from '#review-capture/domain/validator/canonicalize-validator-parts/canonicalize-validator-parts.ts';
import { hashValidatorRequest } from '#review-capture/domain/validator/hash-validator-request/hash-validator-request.ts';

vi.mock('#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts');
vi.mock('#review-capture/domain/validator/canonicalize-validator-parts/canonicalize-validator-parts.ts');

describe('hashValidatorRequest', () => {
  it('hashes the schema, the binding, the policy, the canonical parts and the correction target under the domain tag', () => {
    const finding = createFixFinding();
    vi.mocked(canonicalizeValidatorParts).mockReturnValue({
      fixFindingIds: ['R3-001'],
      fixFindings: [finding],
      correctionPaths: ['src/a.ts'],
    });
    vi.mocked(hashRoleRequest).mockReturnValue('sha256:hash');
    const binding = { lineage: 'review-0123456789abcdef', revision: 'sha256:rev', targetIdentity: 'sha256:target' };

    const hash = hashValidatorRequest({
      binding,
      policy: 'policy',
      fixFindings: [finding],
      correctionPaths: ['src/a.ts'],
      correctionTargetIdentity: 'sha256:correction',
    });

    expect(hashRoleRequest).toHaveBeenCalledWith('rdd.review-validator-request/v1', {
      schema: 'rdd.review-validator-request/v1',
      binding,
      policy: 'policy',
      fixFindingIds: ['R3-001'],
      fixFindings: [finding],
      correctionPaths: ['src/a.ts'],
      correctionTargetIdentity: 'sha256:correction',
    });
    expect(hash).toBe('sha256:hash');
  });
});
