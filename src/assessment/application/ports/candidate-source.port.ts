import type { CandidateKind } from '#assessment/domain/assessment/assessment.model.ts';

export interface ResolvedCandidate {
  readonly kind: CandidateKind;
  readonly projection?: 'staged';
  readonly baseRef?: string;
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly identity: string;
  readonly pathsDigest: string;
}

export type CandidateRefusal = 'base_ref_unresolvable' | 'worktree_dirty_without_committed_only';

export type CandidateResolution =
  | { readonly kind: 'resolved'; readonly candidate: ResolvedCandidate }
  | { readonly kind: 'refused'; readonly reason: CandidateRefusal };

export interface CandidateRequest {
  readonly baseRef?: string;
  readonly committedOnly: boolean;
  readonly workspaceOverlay?: boolean;
  readonly projection?: 'workspace' | 'staged';
}

export interface CandidateSource {
  readonly resolve: (request: CandidateRequest) => Promise<CandidateResolution>;
}
