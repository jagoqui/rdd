import { readObject, resolveRef } from 'isomorphic-git';

import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import { hasErrorCode } from '#snapshot/infrastructure/has-error-code/has-error-code.ts';
import { toIsomorphicGitFs } from '#snapshot/infrastructure/isomorphic-git-fs/isomorphic-git-fs.adapter.ts';
import type { RepositoryObjectReader } from '#snapshot/infrastructure/isomorphic-git-object-reader/repository-object-reader.model.ts';

export const createIsomorphicGitObjectReader = (fs: RepositoryFs, commonDir: string): RepositoryObjectReader => {
  const isomorphicFs = toIsomorphicGitFs(fs);
  const cache = {};
  return {
    read: async (oid) => {
      const result = await readObject({ fs: isomorphicFs, gitdir: commonDir, oid, format: 'content', cache });
      if (result.format !== 'content') {
        throw new Error(`object ${oid} was not returned as raw content`);
      }
      return { type: result.type, content: result.object };
    },
    resolveRef: async (gitDir, ref) => {
      try {
        return await resolveRef({ fs: isomorphicFs, gitdir: gitDir, ref });
      } catch (error) {
        if (hasErrorCode(error, ['NotFoundError'])) {
          return undefined;
        }
        throw error;
      }
    },
  };
};
