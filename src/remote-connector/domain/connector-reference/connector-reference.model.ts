export type ConnectorReference =
  | { readonly kind: 'absent' }
  | { readonly kind: 'reference'; readonly location: string; readonly isUrl: boolean }
  | { readonly kind: 'invalid'; readonly reason: 'not_absolute' | 'unsupported_url'; readonly value: string };
