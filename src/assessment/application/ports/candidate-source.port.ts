import type { CandidateKind } from '#assessment/domain/assessment/assessment.model.ts';
import type {
  UntrackedDeclaration,
  UntrackedInventoryView,
  UntrackedScopeRefusal,
} from '#shared/domain/untracked-declaration/untracked-declaration.model.ts';

export interface ResolvedCandidate {
  readonly kind: CandidateKind;
  readonly projection?: 'staged';
  readonly baseRef?: string;
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly identity: string;
  readonly pathsDigest: string;
}

export type CandidateRefusal =
  | 'base_ref_unresolvable'
  | 'worktree_dirty_without_committed_only'
  | 'untracked_inventory_undeclared'
  | UntrackedScopeRefusal;

export type CandidateResolution =
  | { readonly kind: 'resolved'; readonly candidate: ResolvedCandidate }
  | {
      readonly kind: 'refused';
      readonly reason: CandidateRefusal;
      // Set when the reason is `untracked_inventory_undeclared`: what the caller has to answer for.
      readonly untracked?: UntrackedInventoryView;
    };

export interface CandidateRequest {
  readonly baseRef?: string;
  readonly committedOnly: boolean;
  readonly workspaceOverlay?: boolean;
  readonly projection?: 'workspace' | 'staged';
  readonly untracked?: UntrackedDeclaration;
}

export interface CandidateSource {
  readonly resolve: (request: CandidateRequest) => Promise<CandidateResolution>;
}
