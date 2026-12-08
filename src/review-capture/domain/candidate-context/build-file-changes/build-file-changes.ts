import type {
  BlobStore,
  EntryPair,
  RenameMatch,
  TreeEntry,
} from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import { entryContent } from '#review-capture/domain/candidate-context/entry-content/entry-content.ts';
import { diffContents } from '#review-capture/domain/diff/diff-contents/diff-contents.ts';
import type { FileChange } from '#review-capture/domain/patch/patch.model.ts';

const addedChange = (path: string, after: TreeEntry, blobs: BlobStore): FileChange => ({
  status: 'added',
  path,
  newMode: after.mode,
  newId: after.id,
  diff: diffContents(undefined, entryContent(after, blobs)),
});

const deletedChange = (path: string, before: TreeEntry, blobs: BlobStore): FileChange => ({
  status: 'deleted',
  path,
  oldMode: before.mode,
  oldId: before.id,
  diff: diffContents(entryContent(before, blobs), undefined),
});

const modifiedChange = (path: string, before: TreeEntry, after: TreeEntry, blobs: BlobStore): FileChange => ({
  status: 'modified',
  path,
  oldMode: before.mode,
  newMode: after.mode,
  oldId: before.id,
  newId: after.id,
  diff: diffContents(entryContent(before, blobs), entryContent(after, blobs)),
});

const renamedChange = ({ source, target, similarity }: RenameMatch, blobs: BlobStore): FileChange => ({
  status: 'renamed',
  path: target.path,
  oldPath: source.path,
  similarity,
  oldMode: source.mode,
  newMode: target.mode,
  oldId: source.id,
  newId: target.id,
  diff: diffContents(entryContent(source, blobs), entryContent(target, blobs)),
});

const changesOf = (
  { path, before, after }: EntryPair,
  renamedTargets: ReadonlyMap<string, RenameMatch>,
  renamedSources: ReadonlySet<string>,
  blobs: BlobStore,
): ReadonlyArray<FileChange> => {
  const rename = renamedTargets.get(path);
  if (rename !== undefined) {
    return [renamedChange(rename, blobs)];
  }
  if (renamedSources.has(path)) {
    return [];
  }
  if (before !== undefined && after !== undefined) {
    return [modifiedChange(path, before, after, blobs)];
  }
  if (after !== undefined) {
    return [addedChange(path, after, blobs)];
  }
  return before === undefined ? [] : [deletedChange(path, before, blobs)];
};

export const buildFileChanges = (
  pairs: ReadonlyArray<EntryPair>,
  renames: ReadonlyArray<RenameMatch>,
  blobs: BlobStore,
): ReadonlyArray<FileChange> => {
  const renamedTargets = new Map(renames.map((rename) => [rename.target.path, rename]));
  const renamedSources = new Set(renames.map((rename) => rename.source.path));
  return pairs.flatMap((pair) => changesOf(pair, renamedTargets, renamedSources, blobs));
};
