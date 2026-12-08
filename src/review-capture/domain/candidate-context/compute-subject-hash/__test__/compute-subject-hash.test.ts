import {
  BASE_TREE_KEY,
  CANDIDATE_TREE_KEY,
  DIFF_DIGEST_KEY,
  MANIFEST_DIGEST_KEY,
  SCHEMA_KEY,
  TARGET_IDENTITY_KEY,
} from '#review-capture/domain/candidate-context/candidate-context.constants.ts';
import { createManifestEntry, createTarget } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { computeSubjectHash } from '#review-capture/domain/candidate-context/compute-subject-hash/compute-subject-hash.ts';
import { digestText } from '#review-capture/domain/role-prompt/digest-text/digest-text.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';

vi.mock('#review-capture/domain/role-prompt/digest-text/digest-text.ts');
vi.mock('#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts');

describe('computeSubjectHash', () => {
  beforeEach(() => {
    vi.mocked(digestText).mockReturnValue('sha256:diff');
    vi.mocked(hashRoleRequest).mockImplementation((domain) => `hash:${domain}`);
  });

  it('binds the target trees, the manifest digest and the patch digest under its own domain', () => {
    const target = createTarget();

    const hash = computeSubjectHash({ target, manifest: [createManifestEntry()], rawPatch: 'PATCH' });

    expect(hash).toBe('hash:rdd.review-candidate-subject/v1');
    expect(hashRoleRequest).toHaveBeenCalledWith('rdd.review-candidate-subject/v1', {
      [SCHEMA_KEY]: 'rdd.review-candidate-subject/v1',
      [TARGET_IDENTITY_KEY]: target.identity,
      [BASE_TREE_KEY]: target.baseTree,
      [CANDIDATE_TREE_KEY]: target.candidateTree,
      [MANIFEST_DIGEST_KEY]: 'hash:rdd.review-candidate-manifest/v1',
      [DIFF_DIGEST_KEY]: 'sha256:diff',
    });
  });

  it('digests the manifest wire entries and the raw patch with their own domains', () => {
    computeSubjectHash({
      target: createTarget(),
      manifest: [createManifestEntry({ path: 'x.ts' })],
      rawPatch: 'PATCH',
    });

    expect(hashRoleRequest).toHaveBeenCalledWith('rdd.review-candidate-manifest/v1', [
      expect.objectContaining({ path: 'x.ts' }),
    ]);
    expect(digestText).toHaveBeenCalledWith('rdd.review-candidate-diff/v1\0PATCH');
  });
});
