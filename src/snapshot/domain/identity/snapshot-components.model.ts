export type TargetKind = 'current-changes' | 'base-diff' | 'fix-diff' | 'base-workspace-overlay';
export type Projection = 'workspace' | 'staged';

export interface SnapshotComponents {
  readonly kind: TargetKind;
  // Absent and `workspace` hash identically, so every identity minted before projections stays valid.
  readonly projection?: Projection;
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly pathsDigest: string;
}
