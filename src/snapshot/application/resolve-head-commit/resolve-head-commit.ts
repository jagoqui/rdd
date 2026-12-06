import { join } from 'node:path';

import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import { parseHead } from '#snapshot/domain/head/parse-head/parse-head.ts';

const decoder = new TextDecoder();

export const resolveHeadCommit = async (
  fs: RepositoryFs,
  refs: Pick<ObjectDatabase, 'resolveRef'>,
  gitDir: string,
  commonDir: string,
): Promise<string | undefined> => {
  const head = await fs.readFileIfExists(join(gitDir, 'HEAD'));
  if (head === undefined) {
    return undefined;
  }
  const target = parseHead(decoder.decode(head));
  if (target.kind === 'ref') {
    return refs.resolveRef(target.perWorktree ? gitDir : commonDir, target.ref);
  }
  return target.kind === 'commit' ? target.oid : undefined;
};
