export type CliCommand =
  | { readonly kind: 'version' }
  | { readonly kind: 'help' }
  | { readonly kind: 'serve'; readonly workspace: string | undefined }
  | { readonly kind: 'error'; readonly message: string };
