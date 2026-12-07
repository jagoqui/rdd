import type { EntryPair } from '#review-capture/domain/candidate-context/candidate-context.model.ts';

export interface TreeReader {
  readonly readChangedEntries: (baseTree: string, candidateTree: string) => Promise<ReadonlyArray<EntryPair>>;
  readonly readBlob: (blobId: string) => Promise<Uint8Array>;
}
