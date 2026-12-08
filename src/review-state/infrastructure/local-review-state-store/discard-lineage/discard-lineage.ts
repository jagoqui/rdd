import { join } from 'node:path';

import type { BeforeRemoval, DiscardOutcome } from '#review-state/application/ports/review-state-store.port.ts';
import type { ReviewRecord } from '#review-state/domain/review-state/review-state.model.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

interface DiscardContext {
  readonly fs: RepositoryFs;
  readonly versionDir: string;
  readonly load: (lineage: string) => Promise<ReviewRecord | undefined>;
}

// Runs under the store lock: the pre-removal step may publish facts, and a throw there keeps the lineage intact.
export const discardLineage = async <Refusal>(
  { fs, versionDir, load }: DiscardContext,
  lineage: string,
  expectedRevision: string,
  beforeRemoval: BeforeRemoval<Refusal>,
): Promise<DiscardOutcome<Refusal>> => {
  const current = await load(lineage);
  if (current === undefined) {
    return { kind: 'missing' };
  }
  if (current.revision !== expectedRevision) {
    return { kind: 'stale', revision: current.revision };
  }
  const refusal = await beforeRemoval(current);
  if (refusal !== undefined) {
    return { kind: 'refused', refusal };
  }
  await fs.removeTree(join(versionDir, lineage));
  return { kind: 'discarded', record: current };
};
