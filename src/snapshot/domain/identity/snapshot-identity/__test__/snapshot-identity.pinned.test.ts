import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';

const COMPONENTS = {
  kind: 'current-changes',
  baseTree: '4b825dc642cb6eb9a060e54bf8d69288fbee4904',
  candidateTree: 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391',
  pathsDigest: `sha256:${'a'.repeat(64)}`,
} as const;

describe('snapshotIdentity pinned bytes', () => {
  it('keeps the workspace identity byte-for-byte, with the projection absent or workspace', () => {
    const absent = snapshotIdentity(COMPONENTS);

    expect(absent).toBe('sha256:130f0cc702affffc4e5bacc56b4d8e1a4b61809a1338e9b9fb7070a3accac710');
    expect(snapshotIdentity({ ...COMPONENTS, projection: 'workspace' })).toBe(absent);
  });

  it('mints a distinct pinned identity for the staged projection', () => {
    expect(snapshotIdentity({ ...COMPONENTS, projection: 'staged' })).toBe(
      'sha256:142b2fc17e83fff0d97f921833ad9342c20026ac48ac70e9e356502fdc1ad99a',
    );
  });

  it('mints a pinned identity of its own for the workspace overlay, apart from any other kind over the same trees', () => {
    const overlay = snapshotIdentity({ ...COMPONENTS, kind: 'base-workspace-overlay' });

    expect(overlay).toBe('sha256:8c2cce319434eecdd6c57c393e144bbd627fe7beadbfbece0519e043402ef976');
    expect(overlay).not.toBe(snapshotIdentity(COMPONENTS));
    expect(snapshotIdentity({ ...COMPONENTS, kind: 'base-diff' })).not.toBe(overlay);
  });
});
