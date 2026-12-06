export type TargetKind = 'current-changes';

export interface SnapshotComponents {
  readonly kind: TargetKind;
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly pathsDigest: string;
}
