import type { TreeEntry } from '#review-capture/domain/candidate-context/candidate-context.model.ts';

export interface TreeReader {
  readonly readTree: (treeId: string) => Promise<ReadonlyArray<TreeEntry>>;
  readonly readBlob: (blobId: string) => Promise<Uint8Array>;
}
