import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface FsResidueStoreOptions {
  readonly fs: RepositoryFs;
  readonly reviewTransactionsDir: string;
}

export interface ReclaimRecord {
  readonly schema: 'rdd.review-reclaim-record/v1';
  readonly status: 'prepared' | 'committed';
  readonly lineage_id: string;
  readonly reason: string;
  readonly actor: string;
  readonly reclaimed_at: string;
  readonly source_path: string;
  readonly quarantine_path: string;
  readonly residue: ReadonlyArray<string>;
}
