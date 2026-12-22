import { join } from 'node:path';

import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import type { AuthorityScan } from '#review-inspect-authority/application/ports/authority-scan.port.ts';
import { scanAuthorityRoot } from '#review-inspect-authority/infrastructure/fs-authority-scan/fs-authority-scan.adapter.ts';
import { decodeRecord } from '#review-state/domain/review-state/decode-record/decode-record.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

// Composition root for `inspect-authority`: no store, no lock, no mode port. It only reads the authority root.
export const createInspectAuthorityPorts = async (requested: ReviewPortsOptions): Promise<AuthorityScan> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const layout = await createRepositoryPorts({ fs: requested.fs }).layoutReader.discover(worktree, []);
  const reviewTransactionsDir = join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions');
  return {
    repositoryRoot: layout.worktree,
    scan: () => scanAuthorityRoot(requested.fs, reviewTransactionsDir, (bytes) => decodeRecord(bytes) !== undefined),
  };
};
