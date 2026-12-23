import { join } from 'node:path';

import type {
  QuarantineRequest,
  RepairProof,
  RepairQuarantine,
} from '#review-repair/application/ports/repair-ports.port.ts';
import type {
  FsRepairQuarantineOptions,
  RepairRecordFile,
} from '#review-repair/infrastructure/fs-repair-quarantine/fs-repair-quarantine.model.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

const RECORD_FILE = 'repair-record.json';
const encoder = new TextEncoder();

// Filesystem-safe and sortable: `2026-12-23T10:00:00.000Z` becomes `20261223T100000000Z`.
const stamp = (iso: string): string => iso.replaceAll(/[-:.]/gu, '');

const isString = (value: unknown): value is string => typeof value === 'string';

interface LooseRecord {
  readonly schema?: unknown;
  readonly status?: unknown;
  readonly lineage_id?: unknown;
  readonly plan_digest?: unknown;
  readonly authority_inventory_revision?: unknown;
  readonly authorization_sha256?: unknown;
  readonly quarantine_path?: unknown;
  readonly retained_verdict?: unknown;
}

const isLoose = (value: unknown): value is LooseRecord => typeof value === 'object' && value !== null;

const isRepairRecord = (value: unknown): value is RepairRecordFile =>
  isLoose(value) &&
  value.schema === 'rdd.review-repair-record/v1' &&
  (value.status === 'prepared' || value.status === 'committed') &&
  [
    value.lineage_id,
    value.plan_digest,
    value.authority_inventory_revision,
    value.authorization_sha256,
    value.quarantine_path,
  ].every(isString) &&
  isLoose(value.retained_verdict);

const parseRecord = (bytes: Uint8Array | undefined): RepairRecordFile | undefined => {
  if (bytes === undefined) {
    return undefined;
  }
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return isRepairRecord(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
};

// Only plain files can be copied byte for byte: a link, a directory or anything else leaves the lineage where it is.
const regularFiles = async (fs: RepositoryFs, source: string): Promise<ReadonlyArray<string> | undefined> => {
  if ((await fs.lstat(source))?.kind !== 'directory') {
    return undefined;
  }
  const names = await fs.readdir(source);
  const kinds = await Promise.all(names.map(async (name) => (await fs.lstat(join(source, name)))?.kind));
  return kinds.every((kind) => kind === 'file') ? names : undefined;
};

const proofOf = (
  {
    lineage,
    planDigest,
    inventoryRevision,
    anomalyClass,
    actor,
    reason,
    authorizationSha256,
    repairedAt,
    verdict,
  }: QuarantineRequest,
  paths: { readonly source: string; readonly directory: string },
  residue: ReadonlyArray<string>,
): Omit<RepairRecordFile, 'status'> => ({
  schema: 'rdd.review-repair-record/v1',
  lineage_id: lineage,
  anomaly_class: anomalyClass,
  plan_digest: planDigest,
  authority_inventory_revision: inventoryRevision,
  authorization_sha256: authorizationSha256,
  actor,
  reason,
  repaired_at: repairedAt,
  source_path: paths.source,
  quarantine_path: paths.directory,
  residue,
  retained_verdict: {
    order: verdict.order,
    subject_hash: verdict.subjectHash,
    artifact_digest: verdict.artifactDigest,
    result_hash: verdict.resultHash,
  },
});

const toProof = (record: RepairRecordFile): RepairProof => ({
  path: record.quarantine_path,
  authorizationSha256: record.authorization_sha256,
  inventoryRevision: record.authority_inventory_revision,
  verdict: {
    order: record.retained_verdict.order,
    subjectHash: record.retained_verdict.subject_hash,
    artifactDigest: record.retained_verdict.artifact_digest,
    resultHash: record.retained_verdict.result_hash,
  },
});

// The port has no rename, so the lineage directory is copied byte for byte, recorded as `prepared` first and
// `committed` last. A crash in between leaves the source in place plus a `prepared` record: nothing is lost.
export const createFsRepairQuarantine = ({
  fs,
  reviewTransactionsDir,
}: FsRepairQuarantineOptions): RepairQuarantine => {
  const versionDir = join(reviewTransactionsDir, 'v2');
  const quarantineRoot = join(reviewTransactionsDir, 'quarantine');
  const prefix = (lineage: string): string => `repair-${lineage}-`;
  return {
    move: async (request) => {
      const source = join(versionDir, request.lineage);
      const names = await regularFiles(fs, source);
      if (names === undefined) {
        return { kind: 'unsupported' };
      }
      const rootStat = await fs.lstat(quarantineRoot);
      if (rootStat !== undefined && rootStat.kind !== 'directory') {
        throw new Error('quarantine root is not a plain directory');
      }
      const directory = join(quarantineRoot, `${prefix(request.lineage)}${stamp(request.repairedAt)}`);
      if ((await fs.lstat(directory)) !== undefined) {
        throw new Error('quarantine directory already exists');
      }
      const base = proofOf(request, { source, directory }, names);
      const write = (status: RepairRecordFile['status']): Promise<void> =>
        fs.writeFileAtomic(join(directory, RECORD_FILE), encoder.encode(JSON.stringify({ ...base, status })));
      await write('prepared');
      await fs.mkdir(join(directory, 'residue'));
      for (const name of names) {
        await fs.writeFileAtomic(join(directory, 'residue', name), await fs.readFile(join(source, name)));
      }
      await fs.removeTree(source);
      await write('committed');
      return { kind: 'moved', path: directory };
    },
    findCommitted: async (lineage, planDigest) => {
      if ((await fs.lstat(quarantineRoot)) === undefined) {
        return undefined;
      }
      const candidates = (await fs.readdir(quarantineRoot)).filter((name) => name.startsWith(prefix(lineage)));
      const records = await Promise.all(
        candidates.map(async (name) => parseRecord(await fs.readFileIfExists(join(quarantineRoot, name, RECORD_FILE)))),
      );
      const found = records.find(
        (record) =>
          record?.status === 'committed' && record.lineage_id === lineage && record.plan_digest === planDigest,
      );
      return found === undefined ? undefined : toProof(found);
    },
  };
};
