import { join } from 'node:path';

import type { ResidueStore } from '#review-reclaim/application/ports/reclaim-ports.port.ts';
import type {
  FsResidueStoreOptions,
  ReclaimRecord,
} from '#review-reclaim/infrastructure/fs-residue-store/fs-residue-store.model.ts';

const encoder = new TextEncoder();

// Filesystem-safe and sortable: `2026-12-23T10:00:00.000Z` becomes `20261223T100000000Z`.
const stamp = (iso: string): string => iso.replaceAll(/[-:.]/gu, '');

// The port has no rename, so the residue is copied byte for byte, recorded as `prepared` first and `committed` last.
// A crash in between leaves the source in place plus a `prepared` record: nothing is lost and a rerun is safe.
export const createFsResidueStore = ({ fs, reviewTransactionsDir }: FsResidueStoreOptions): ResidueStore => {
  const versionDir = join(reviewTransactionsDir, 'v2');
  const quarantineRoot = join(reviewTransactionsDir, 'quarantine');
  return {
    inspect: async (lineage) => {
      const source = join(versionDir, lineage);
      const stat = await fs.lstat(source);
      if (stat === undefined) {
        return undefined;
      }
      // A link or file in place of the directory is never followed: it is reported as unsupported residue.
      if (stat.kind !== 'directory') {
        return [{ name: lineage, kind: 'other' }];
      }
      const names = await fs.readdir(source);
      return Promise.all(
        names.map(async (name) => ({ name, kind: (await fs.lstat(join(source, name)))?.kind ?? 'other' })),
      );
    },
    quarantine: async ({ lineage, reason, actor }, residue, reclaimedAt) => {
      const rootStat = await fs.lstat(quarantineRoot);
      if (rootStat !== undefined && rootStat.kind !== 'directory') {
        throw new Error('quarantine root is not a plain directory');
      }
      const directory = join(quarantineRoot, `${lineage}-${stamp(reclaimedAt)}`);
      if ((await fs.lstat(directory)) !== undefined) {
        throw new Error('quarantine directory already exists');
      }
      const source = join(versionDir, lineage);
      const base = {
        schema: 'rdd.review-reclaim-record/v1',
        lineage_id: lineage,
        reason,
        actor,
        reclaimed_at: reclaimedAt,
        source_path: source,
        quarantine_path: directory,
        residue,
      } as const;
      const write = (status: ReclaimRecord['status']): Promise<void> =>
        fs.writeFileAtomic(join(directory, 'reclaim-record.json'), encoder.encode(JSON.stringify({ ...base, status })));
      await write('prepared');
      await fs.mkdir(join(directory, 'residue'));
      for (const name of residue) {
        await fs.writeFileAtomic(join(directory, 'residue', name), await fs.readFile(join(source, name)));
      }
      await fs.removeTree(source);
      await write('committed');
      return directory;
    },
  };
};
