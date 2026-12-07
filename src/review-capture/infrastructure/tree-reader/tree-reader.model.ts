export interface TreeObjectEntry {
  readonly name: string;
  readonly mode: number;
  readonly oid: string;
}

export interface GitObjectSource {
  readonly read: (oid: string) => Promise<{ readonly content: Uint8Array }>;
  readonly readTree: (oid: string) => Promise<ReadonlyArray<TreeObjectEntry>>;
}
