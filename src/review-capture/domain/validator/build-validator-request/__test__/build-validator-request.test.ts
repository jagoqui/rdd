import { createFixFinding } from '#review-capture/domain/correction-plan/__test__/correction-plan.fixture.ts';
import { buildValidatorRequest } from '#review-capture/domain/validator/build-validator-request/build-validator-request.ts';
import { canonicalizeValidatorParts } from '#review-capture/domain/validator/canonicalize-validator-parts/canonicalize-validator-parts.ts';

vi.mock('#review-capture/domain/validator/canonicalize-validator-parts/canonicalize-validator-parts.ts');

describe('buildValidatorRequest', () => {
  it('assembles the request from the canonical parts, the frozen policy and the issued hash', () => {
    const finding = createFixFinding();
    vi.mocked(canonicalizeValidatorParts).mockReturnValue({
      fixFindingIds: ['R3-001'],
      fixFindings: [finding],
      correctionPaths: ['src/a.ts'],
    });

    const request = buildValidatorRequest({
      policy: 'keep functions short',
      fixFindings: [finding],
      correctionPaths: ['src/a.ts', 'src/a.ts'],
      correctionTargetIdentity: 'sha256:target',
      requestHash: 'sha256:hash',
    });

    expect(canonicalizeValidatorParts).toHaveBeenCalledWith({
      fixFindings: [finding],
      correctionPaths: ['src/a.ts', 'src/a.ts'],
    });
    expect(request).toEqual({
      schema: 'rdd.review-validator-request/v1',
      requestHash: 'sha256:hash',
      policy: 'keep functions short',
      fixFindingIds: ['R3-001'],
      fixFindings: [finding],
      correctionPaths: ['src/a.ts'],
      correctionTargetIdentity: 'sha256:target',
    });
  });
});
