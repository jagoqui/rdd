import type { ContextPorts } from '#review-capture/application/context/context.model.ts';
import type { TreeReader } from '#review-capture/application/ports/tree-reader.port.ts';
import { buildFileChanges } from '#review-capture/domain/candidate-context/build-file-changes/build-file-changes.ts';
import type {
  BlobStore,
  EntryPair,
  TreeEntry,
} from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import { detectRenames } from '#review-capture/domain/candidate-context/detect-renames/detect-renames.ts';
import { entryClass } from '#review-capture/domain/candidate-context/entry-class/entry-class.ts';
import { pairTreeEntries } from '#review-capture/domain/candidate-context/pair-tree-entries/pair-tree-entries.ts';
import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import type { FileChange } from '#review-capture/domain/patch/patch.model.ts';

const indexByPath = (entries: ReadonlyArray<TreeEntry>): ReadonlyMap<string, TreeEntry> =>
  new Map(entries.filter(({ kind }) => kind !== 'tree').map((entry) => [entry.path, entry]));

const blobIdOf = (entry: TreeEntry | undefined): ReadonlyArray<string> =>
  entry === undefined || entryClass(entry) === 'gitlink' ? [] : [entry.id];

const blobIdsOf = (pairs: ReadonlyArray<EntryPair>): ReadonlyArray<string> => [
  ...new Set(pairs.flatMap(({ before, after }) => [...blobIdOf(before), ...blobIdOf(after)])),
];

const readBlobs = async (trees: TreeReader, ids: ReadonlyArray<string>): Promise<BlobStore> => {
  const blobs = new Map<string, Uint8Array>();
  for (const id of ids) {
    blobs.set(id, await trees.readBlob(id));
  }
  return blobs;
};

export const loadFileChanges = async (
  { trees }: ContextPorts,
  { baseTree, candidateTree }: CandidateTarget,
): Promise<ReadonlyArray<FileChange>> => {
  const [before, after] = await Promise.all([trees.readTree(baseTree), trees.readTree(candidateTree)]);
  const pairs = pairTreeEntries(indexByPath(before), indexByPath(after));
  const blobs = await readBlobs(trees, blobIdsOf(pairs));
  return buildFileChanges(pairs, detectRenames(pairs, blobs), blobs);
};
