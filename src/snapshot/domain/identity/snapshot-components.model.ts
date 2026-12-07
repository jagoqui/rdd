export type TargetKind = 'current-changes' | 'base-diff' | 'fix-diff';

export interface SnapshotComponents {
  readonly kind: TargetKind;
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly pathsDigest: string;
}
