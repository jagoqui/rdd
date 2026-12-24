import type { RepositoriesWire } from '#cross-repository/domain/repositories-wire/repositories-wire.model.ts';

// A repository a review may target, published by name; `root` is its canonical worktree root.
export interface AllowedRepository {
  readonly name: string;
  readonly root: string;
}

export type RootRefusalReason = 'root_unavailable' | 'repository_name_collision' | 'repository_unknown' | 'root_escape';

export interface RootRefusal {
  readonly kind: 'refused';
  readonly reason: RootRefusalReason;
  readonly detail: string;
}

export type ListOutcome =
  { readonly kind: 'listed'; readonly repositories: ReadonlyArray<AllowedRepository> } | RootRefusal;

export type ResolveOutcome = { readonly kind: 'resolved'; readonly name: string; readonly root: string } | RootRefusal;

export type ListRepositoriesOutcome = { readonly kind: 'listed'; readonly wire: RepositoriesWire } | RootRefusal;
