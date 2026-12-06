import { pathsDigest } from '#snapshot/domain/identity/paths-digest/paths-digest.ts';
import { taggedDigest } from '#snapshot/domain/identity/tagged-digest/tagged-digest.ts';

vi.mock('#snapshot/domain/identity/tagged-digest/tagged-digest.ts');

describe('pathsDigest', () => {
  it('digests the sorted paths under the rdd.paths/v1 domain', () => {
    vi.mocked(taggedDigest).mockReturnValue('sha256:paths');

    expect(pathsDigest(['a', 'b'])).toBe('sha256:paths');
    expect(taggedDigest).toHaveBeenCalledWith('rdd.paths/v1', ['a', 'b']);
  });
});
