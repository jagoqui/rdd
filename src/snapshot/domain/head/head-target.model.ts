export type HeadTarget =
  | { readonly kind: 'commit'; readonly oid: string }
  | { readonly kind: 'ref'; readonly ref: string; readonly perWorktree: boolean }
  | { readonly kind: 'unknown' };
