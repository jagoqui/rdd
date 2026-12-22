export type TargetEvidenceKind = 'current-changes' | 'base-diff' | 'fix-diff' | 'base-workspace-overlay';

export interface TargetEvidence {
  readonly kind: TargetEvidenceKind;
  readonly projection?: 'workspace' | 'staged';
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly pathsDigest: string;
}

export type ParsedTargetEvidence =
  { readonly kind: 'parsed'; readonly evidence: TargetEvidence } | { readonly kind: 'invalid' };
