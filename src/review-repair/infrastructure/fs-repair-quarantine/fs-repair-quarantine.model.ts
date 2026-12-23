import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface FsRepairQuarantineOptions {
  readonly fs: RepositoryFs;
  readonly reviewTransactionsDir: string;
}

export interface RepairRecordFile {
  readonly schema: 'rdd.review-repair-record/v1';
  readonly status: 'prepared' | 'committed';
  readonly lineage_id: string;
  readonly anomaly_class: string;
  readonly plan_digest: string;
  readonly authority_inventory_revision: string;
  readonly authorization_sha256: string;
  readonly actor: string;
  readonly reason: string;
  readonly repaired_at: string;
  readonly source_path: string;
  readonly quarantine_path: string;
  readonly residue: ReadonlyArray<string>;
  readonly retained_verdict: {
    readonly order: number;
    readonly subject_hash: string;
    readonly artifact_digest: string;
    readonly result_hash: string;
  };
}
