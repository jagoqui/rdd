import type { UntrackedDeclaration } from '#shared/domain/untracked-declaration/untracked-declaration.model.ts';

export type UntrackedFlags =
  | { readonly kind: 'absent' }
  | { readonly kind: 'invalid' }
  | { readonly kind: 'declared'; readonly declaration: UntrackedDeclaration };
