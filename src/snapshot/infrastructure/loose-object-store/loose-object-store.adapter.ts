import { join } from 'node:path';
import { deflateSync, inflateSync } from 'node:zlib';

import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import { frameObject } from '#snapshot/domain/git-object/frame-object/frame-object.ts';
import { parseFramedObject } from '#snapshot/domain/git-object/parse-framed-object/parse-framed-object.ts';
import type { LooseObjectStore } from '#snapshot/infrastructure/loose-object-store/loose-object-store.model.ts';

// git loose-object format (zlib of `<type> <size>\0<content>`), so git can use `<ns>/objects` as an alternate.
export const createLooseObjectStore = (stateFs: RepositoryFs, directory: string): LooseObjectStore => {
  const loosePath = (oid: string): string => join(directory, oid.slice(0, 2), oid.slice(2));
  return {
    read: async (oid) => {
      const loose = await stateFs.readFileIfExists(loosePath(oid));
      return loose === undefined ? undefined : parseFramedObject(inflateSync(loose));
    },
    write: async (type, content, oid) => {
      const path = loosePath(oid);
      if ((await stateFs.lstat(path)) !== undefined) {
        return false;
      }
      await stateFs.writeFileAtomic(path, deflateSync(frameObject(type, content)));
      return true;
    },
  };
};
