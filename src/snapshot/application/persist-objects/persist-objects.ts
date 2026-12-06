import { mapLimit } from '#shared/application/map-limit/map-limit.ts';
import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import type { PendingObject } from '#snapshot/domain/candidate-tree/candidate-tree.model.ts';

export const persistObjects = async (
  objects: Pick<ObjectDatabase, 'write'>,
  blobs: ReadonlyArray<PendingObject>,
  trees: ReadonlyArray<PendingObject>,
  concurrency: number,
): Promise<number> => {
  const writtenBlobs = await mapLimit(blobs, concurrency, (blob) => objects.write('blob', blob.content, blob.oid));
  const writtenTrees = await mapLimit(trees, concurrency, (tree) => objects.write('tree', tree.content, tree.oid));
  return [...writtenBlobs, ...writtenTrees].filter(Boolean).length;
};
