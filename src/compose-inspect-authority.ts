import { join } from 'node:path';

import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import type { AuthorityScan } from '#review-inspect-authority/application/ports/authority-scan.port.ts';
import type { InspectedRecord } from '#review-inspect-authority/domain/inspect-edges/inspect-edges.model.ts';
import { scanAuthorityRoot } from '#review-inspect-authority/infrastructure/fs-authority-scan/fs-authority-scan.adapter.ts';
import { decodeRecord } from '#review-state/domain/review-state/decode-record/decode-record.ts';
import type { ReviewRecord } from '#review-state/domain/review-state/review-state.model.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

const toInspected = (record: ReviewRecord | undefined): InspectedRecord | undefined =>
  record === undefined
    ? undefined
    : {
        lineage: record.state.lineage,
        revision: record.revision,
        targetIdentity: record.state.target.identity,
        candidateTree: record.state.target.candidateTree,
        ...(record.state.recovery === undefined
          ? {}
          : {
              recovery: {
                predecessorLineage: record.state.recovery.predecessorLineage,
                predecessorRevision: record.state.recovery.predecessorRevision,
                disposition: record.state.recovery.disposition,
              },
            }),
      };

// Composition root for `inspect-authority`: no store, no lock, no mode port. It only reads the authority root.
export const createInspectAuthorityPorts = async (requested: ReviewPortsOptions): Promise<AuthorityScan> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const layout = await createRepositoryPorts({ fs: requested.fs }).layoutReader.discover(worktree, []);
  const reviewTransactionsDir = join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions');
  return {
    repositoryRoot: layout.worktree,
    scan: () => scanAuthorityRoot(requested.fs, reviewTransactionsDir, (bytes) => toInspected(decodeRecord(bytes))),
  };
};
