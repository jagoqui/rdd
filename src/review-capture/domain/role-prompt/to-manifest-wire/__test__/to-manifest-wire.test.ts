import { createManifestEntry } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { OLD_PATH_KEY } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';
import { toManifestWire } from '#review-capture/domain/role-prompt/to-manifest-wire/to-manifest-wire.ts';

describe('toManifestWire', () => {
  it('maps an entry to its snake_case wire keys', () => {
    expect(toManifestWire(createManifestEntry({ additions: 3, deletions: 4 }))).toEqual({
      path: 'src/a.ts',
      status: 'modified',
      binary: false,
      generated: false,
      additions: 3,
      deletions: 4,
    });
  });

  it('carries the old path of a rename', () => {
    expect(toManifestWire(createManifestEntry({ status: 'renamed', oldPath: 'src/b.ts' }))).toMatchObject({
      [OLD_PATH_KEY]: 'src/b.ts',
    });
  });
});
