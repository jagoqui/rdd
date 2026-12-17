// Loads the connector module a reference points at and returns its exports untouched. Whether the exports are the
// right ones is the use case's decision, not the loader's.
export interface ConnectorModuleLoader {
  readonly load: (reference: { readonly location: string; readonly isUrl: boolean }) => Promise<unknown>;
}
