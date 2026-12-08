import type { TreeReader } from '#review-capture/application/ports/tree-reader.port.ts';
import { comparePaths } from '#review-capture/domain/candidate-context/compare-paths/compare-paths.ts';
import { listChangedPairs } from '#review-capture/infrastructure/tree-reader/list-changed-pairs/list-changed-pairs.ts';
import type { GitObjectSource } from '#review-capture/infrastructure/tree-reader/tree-reader.model.ts';

export const createTreeReader = (source: GitObjectSource): TreeReader => ({
  readChangedEntries: async (baseTree, candidateTree) =>
    [...(await listChangedPairs(source, baseTree, candidateTree, ''))].sort((left, right) =>
      comparePaths(left.path, right.path),
    ),
  readBlob: async (blobId) => (await source.read(blobId)).content,
});
