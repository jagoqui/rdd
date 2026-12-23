import { join } from 'node:path';

import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import { createLock, createStateStore } from '#compose-state-store.ts';
import { scanAuthorityRoot } from '#review-inspect-authority/infrastructure/fs-authority-scan/fs-authority-scan.adapter.ts';
import type { RepairPorts } from '#review-repair/application/ports/repair-ports.port.ts';
import type { InventoryRecord } from '#review-repair/domain/repairable-state/repairable-state.model.ts';
import { createFsRepairQuarantine } from '#review-repair/infrastructure/fs-repair-quarantine/fs-repair-quarantine.adapter.ts';
import { decodeRecord } from '#review-state/domain/review-state/decode-record/decode-record.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

// Composition root for `repair`: the `v2/LOCK` every store writer takes, plus a whole-store read for the inventory.
// Like reclaim and reopen-results it is maintenance sanctioned apart from the mode switch, so there is no mode port.
export const createRepairPorts = async (requested: ReviewPortsOptions): Promise<RepairPorts> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const layout = await createRepositoryPorts({ fs: requested.fs }).layoutReader.discover(worktree, []);
  const reviewTransactionsDir = join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions');
  const { read } = createStateStore({ ...requested, worktree }, reviewTransactionsDir);
  return {
    repository: layout.worktree,
    lock: createLock(requested, join(reviewTransactionsDir, 'v2', 'LOCK')),
    inventory: {
      read: async () => {
        const entries = await scanAuthorityRoot(
          requested.fs,
          reviewTransactionsDir,
          (bytes) => decodeRecord(bytes) !== undefined,
        );
        if (entries.some(({ state }) => state !== 'loaded')) {
          return { kind: 'incomplete' };
        }
        const records = await Promise.all(entries.map(({ name }) => read(name)));
        const loaded = records.flatMap(
          (record): Array<InventoryRecord> =>
            record === undefined
              ? []
              : [{ lineage: record.state.lineage, revision: record.revision, state: record.state }],
        );
        return loaded.length === entries.length ? { kind: 'complete', records: loaded } : { kind: 'incomplete' };
      },
    },
    quarantine: createFsRepairQuarantine({ fs: requested.fs, reviewTransactionsDir }),
    clock: requested.clock,
  };
};
