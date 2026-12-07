import { BASE_DIFF_KIND, CURRENT_CHANGES_KIND, FIX_DIFF_KIND } from '#snapshot/domain/identity/identity.constants.ts';
import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';

const equalTrees = { baseTree: 'a'.repeat(40), candidateTree: 'b'.repeat(40), pathsDigest: 'sha256:paths' };

describe('snapshotIdentity across target kinds', () => {
  it('never lets a fix-diff identity equal a current-changes or base-diff identity over equal trees and paths', () => {
    const identities = ([CURRENT_CHANGES_KIND, BASE_DIFF_KIND, FIX_DIFF_KIND] as const).map((kind) =>
      snapshotIdentity({ kind, ...equalTrees }),
    );

    expect(new Set(identities).size).toBe(3);
  });

  it('names the fix-diff kind with its wire spelling', () => {
    expect(FIX_DIFF_KIND).toBe('fix-diff');
  });
});
