// What a caller answers about the untracked files of a worktree. It crosses the assessment, snapshot and review-start
// capabilities, so it lives in the shared kernel.
export interface UntrackedDeclaration {
  readonly scope: 'exclude' | 'select';
  // The digest of the inventory the caller saw, so a declaration never applies to a different worktree state.
  readonly expectedInventory: string;
  readonly paths: ReadonlyArray<string>;
}

export type UntrackedScopeRefusal =
  'intended_untracked_ineligible' | 'stale_untracked_inventory' | 'untracked_scope_undiscoverable';

// The untracked files a caller still has to answer for, with the digest that binds the answer to this exact list.
export interface UntrackedInventoryView {
  readonly inventory: ReadonlyArray<string>;
  readonly digest: string;
}
