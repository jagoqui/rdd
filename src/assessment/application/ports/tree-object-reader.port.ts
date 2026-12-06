export interface TreeObjectEntry {
  readonly name: string;
  readonly mode: number;
  readonly oid: string;
}

export interface TreeObjectReader {
  readonly readTree: (oid: string) => Promise<ReadonlyArray<TreeObjectEntry>>;
  readonly readBlob: (oid: string) => Promise<Uint8Array>;
}
