import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type {
  UntrackedDeclaration,
  UntrackedScopeRefusal,
} from '#shared/domain/untracked-declaration/untracked-declaration.model.ts';

export interface ResolveUntrackedScopeRequest {
  readonly fs: RepositoryFs;
  readonly worktree: string;
  readonly commonDir: string;
  readonly trackedPaths: ReadonlySet<string>;
  readonly globalExcludeFiles?: ReadonlyArray<string>;
  readonly declaration?: UntrackedDeclaration;
}

export type UntrackedScopeOutcome =
  | { readonly kind: 'none' }
  | { readonly kind: 'required'; readonly inventory: ReadonlyArray<string>; readonly digest: string }
  | { readonly kind: 'declared'; readonly intended: ReadonlyArray<string> }
  | { readonly kind: 'refused'; readonly reason: UntrackedScopeRefusal };
