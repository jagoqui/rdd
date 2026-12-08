import { SUBPROJECT_PREFIX } from '#review-capture/domain/candidate-context/candidate-context.constants.ts';
import type { BlobStore, TreeEntry } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import { entryClass } from '#review-capture/domain/candidate-context/entry-class/entry-class.ts';

const encoder = new TextEncoder();

export const entryContent = (entry: TreeEntry, blobs: BlobStore): Uint8Array => {
  if (entryClass(entry) === 'gitlink') {
    return encoder.encode(`${SUBPROJECT_PREFIX}${entry.id}\n`);
  }
  const content = blobs.get(entry.id);
  if (content === undefined) {
    throw new Error(`missing blob ${entry.id}`);
  }
  return content;
};
