import type { TreeObjectEntry } from '#assessment/application/ports/tree-object-reader.port.ts';

export interface GitObjectSource {
  readonly read: (oid: string) => Promise<{ readonly content: Uint8Array }>;
  readonly readTree: (oid: string) => Promise<ReadonlyArray<TreeObjectEntry>>;
}
