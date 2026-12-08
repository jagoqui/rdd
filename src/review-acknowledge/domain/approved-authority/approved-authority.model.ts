export interface ApprovedAuthorityState {
  readonly lineage: string;
  readonly worktree: string;
  readonly status: string;
  readonly target: { readonly identity: string; readonly candidateTree: string };
  readonly acknowledgementToken?: string;
  readonly capture?: { readonly correction?: { readonly snapshot?: string } };
}

export interface ApprovedAuthority {
  readonly revision: string;
  readonly state: ApprovedAuthorityState;
}
