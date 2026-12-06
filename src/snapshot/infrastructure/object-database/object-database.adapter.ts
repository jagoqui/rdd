import { join } from 'node:path';

import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import { decodeTree } from '#snapshot/domain/git-object/decode-tree/decode-tree.ts';
import { EMPTY_TREE } from '#snapshot/domain/git-object/git-object.constants.ts';
import type { StoredObject } from '#snapshot/domain/git-object/git-object.model.ts';
import { createIsomorphicGitObjectReader } from '#snapshot/infrastructure/isomorphic-git-object-reader/isomorphic-git-object-reader.adapter.ts';
import { createLooseObjectStore } from '#snapshot/infrastructure/loose-object-store/loose-object-store.adapter.ts';

const EMPTY_TREE_OBJECT: StoredObject = { type: 'tree', content: new Uint8Array(0) };

export const createObjectDatabase = (
  repoFs: RepositoryFs,
  stateFs: RepositoryFs,
  commonDir: string,
  namespace: string,
): ObjectDatabase => {
  const store = createLooseObjectStore(stateFs, join(commonDir, namespace, 'objects'));
  const repository = createIsomorphicGitObjectReader(repoFs, commonDir);
  const read = async (oid: string): Promise<StoredObject> => {
    if (oid === EMPTY_TREE) {
      return EMPTY_TREE_OBJECT;
    }
    return (await store.read(oid)) ?? repository.read(oid);
  };
  return {
    read,
    readTree: async (oid) => {
      const object = await read(oid);
      if (object.type !== 'tree') {
        throw new Error(`object ${oid} is a ${object.type}, not a tree`);
      }
      return decodeTree(object.content);
    },
    resolveRef: repository.resolveRef,
    write: store.write,
  };
};
