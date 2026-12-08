import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';
import { taggedDigest } from '#snapshot/domain/identity/tagged-digest/tagged-digest.ts';

vi.mock('#snapshot/domain/identity/tagged-digest/tagged-digest.ts');

describe('snapshotIdentity', () => {
  it('digests kind, base tree, candidate tree and paths digest in that order under rdd.review-snapshot/v3', () => {
    vi.mocked(taggedDigest).mockReturnValue('sha256:identity');

    const identity = snapshotIdentity({
      kind: 'current-changes',
      baseTree: 'base',
      candidateTree: 'candidate',
      pathsDigest: 'sha256:paths',
    });

    expect(identity).toBe('sha256:identity');
    expect(taggedDigest).toHaveBeenCalledWith('rdd.review-snapshot/v3', [
      'current-changes',
      'base',
      'candidate',
      'sha256:paths',
    ]);
  });
});
