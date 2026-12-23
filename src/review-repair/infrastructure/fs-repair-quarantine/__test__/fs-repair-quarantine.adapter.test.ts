import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { QuarantineRequest } from '#review-repair/application/ports/repair-ports.port.ts';
import { createFsRepairQuarantine } from '#review-repair/infrastructure/fs-repair-quarantine/fs-repair-quarantine.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

const roots: Array<string> = [];
const AT = '2026-12-23T10:00:00.000Z';
const request: QuarantineRequest = {
  lineage: 'l-1',
  planDigest: 'sha256:plan',
  inventoryRevision: 'sha256:inv',
  anomalyClass: 'rejected_targeted_validator_terminal',
  actor: 'me',
  reason: 'rejected',
  authorizationSha256: 'sha256:auth',
  repairedAt: AT,
  verdict: { order: 3, subjectHash: 's', artifactDigest: 'a', resultHash: 'r' },
};

const newQuarantine = () => {
  const reviewTransactionsDir = mkdtempSync(join(tmpdir(), 'rdd-repair-'));
  roots.push(reviewTransactionsDir);
  const source = join(reviewTransactionsDir, 'v2', 'l-1');
  mkdirSync(source, { recursive: true });
  writeFileSync(join(source, 'review-state.json'), '{"state":1}');
  writeFileSync(join(source, 'extra.txt'), 'x');
  const quarantine = createFsRepairQuarantine({ fs: createNodeRepositoryFs(), reviewTransactionsDir });
  return { reviewTransactionsDir, source, quarantine, root: join(reviewTransactionsDir, 'quarantine') };
};

afterAll(() => {
  for (const root of roots) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe('createFsRepairQuarantine move', () => {
  it('copies every file under a committed proof and removes the lineage directory', async () => {
    const { source, quarantine, root } = newQuarantine();

    const outcome = await quarantine.move(request);

    expect(outcome).toEqual({ kind: 'moved', path: join(root, 'repair-l-1-20261223T100000000Z') });
    expect(existsSync(source)).toBe(false);
    const directory = join(root, 'repair-l-1-20261223T100000000Z');
    expect(readFileSync(join(directory, 'residue', 'review-state.json'), 'utf8')).toBe('{"state":1}');
    expect(readFileSync(join(directory, 'residue', 'extra.txt'), 'utf8')).toBe('x');
    expect(JSON.parse(readFileSync(join(directory, 'repair-record.json'), 'utf8'))).toMatchObject({
      schema: 'rdd.review-repair-record/v1',
      status: 'committed',
      lineage_id: 'l-1',
      plan_digest: 'sha256:plan',
      authorization_sha256: 'sha256:auth',
      actor: 'me',
      reason: 'rejected',
      repaired_at: AT,
      source_path: source,
      quarantine_path: directory,
      residue: ['extra.txt', 'review-state.json'],
      retained_verdict: { order: 3, subject_hash: 's', artifact_digest: 'a', result_hash: 'r' },
    });
  });

  it('refuses without touching anything when the lineage is absent, not a directory or holds a non-file', async () => {
    const absent = newQuarantine();
    rmSync(absent.source, { recursive: true });
    await expect(absent.quarantine.move(request)).resolves.toEqual({ kind: 'unsupported' });

    const asFile = newQuarantine();
    rmSync(asFile.source, { recursive: true });
    writeFileSync(asFile.source, 'x');
    await expect(asFile.quarantine.move(request)).resolves.toEqual({ kind: 'unsupported' });

    const withLink = newQuarantine();
    symlinkSync('extra.txt', join(withLink.source, 'link'));
    await expect(withLink.quarantine.move(request)).resolves.toEqual({ kind: 'unsupported' });
    expect(readdirSync(withLink.source).toSorted()).toEqual(['extra.txt', 'link', 'review-state.json']);
    expect(existsSync(withLink.root)).toBe(false);
  });

  it('fails loudly rather than reuse a quarantine root that is not a plain directory or a directory already taken', async () => {
    const rooted = newQuarantine();
    writeFileSync(rooted.root, 'not a directory');
    await expect(rooted.quarantine.move(request)).rejects.toThrow('quarantine root is not a plain directory');
    expect(existsSync(rooted.source)).toBe(true);

    const taken = newQuarantine();
    mkdirSync(join(taken.root, 'repair-l-1-20261223T100000000Z'), { recursive: true });
    await expect(taken.quarantine.move(request)).rejects.toThrow('quarantine directory already exists');
    expect(existsSync(taken.source)).toBe(true);
  });
});

describe('createFsRepairQuarantine findCommitted', () => {
  it('finds nothing before any quarantine exists', async () => {
    const { quarantine } = newQuarantine();

    await expect(quarantine.findCommitted('l-1', 'sha256:plan')).resolves.toBeUndefined();
  });

  it('finds the committed proof of this lineage and plan, with its retained verdict', async () => {
    const { quarantine, root } = newQuarantine();
    await quarantine.move(request);

    await expect(quarantine.findCommitted('l-1', 'sha256:plan')).resolves.toEqual({
      path: join(root, 'repair-l-1-20261223T100000000Z'),
      authorizationSha256: 'sha256:auth',
      inventoryRevision: 'sha256:inv',
      verdict: { order: 3, subjectHash: 's', artifactDigest: 'a', resultHash: 'r' },
    });
    await expect(quarantine.findCommitted('l-1', 'sha256:other')).resolves.toBeUndefined();
    await expect(quarantine.findCommitted('l-2', 'sha256:plan')).resolves.toBeUndefined();
  });

  it('ignores a prepared record and any record it cannot read', async () => {
    const { quarantine, root } = newQuarantine();
    const record = (name: string, body: string) => {
      mkdirSync(join(root, name), { recursive: true });
      writeFileSync(join(root, name, 'repair-record.json'), body);
    };
    const base = {
      schema: 'rdd.review-repair-record/v1',
      lineage_id: 'l-1',
      plan_digest: 'sha256:plan',
      authority_inventory_revision: 'i',
      authorization_sha256: 'a',
      quarantine_path: 'q',
      retained_verdict: { order: 0, subject_hash: 's', artifact_digest: 'a', result_hash: 'r' },
    };
    record('repair-l-1-prepared', JSON.stringify({ ...base, status: 'prepared' }));
    record('repair-l-1-garbage', '{not json');
    record('repair-l-1-null', 'null');
    record('repair-l-1-foreign', JSON.stringify({ ...base, schema: 'other', status: 'committed' }));
    record('repair-l-1-status', JSON.stringify({ ...base, status: 'done' }));
    record('repair-l-1-partial', JSON.stringify({ schema: base.schema, status: 'committed', lineage_id: 'l-1' }));
    record('repair-l-1-noverdict', JSON.stringify({ ...base, status: 'committed', retained_verdict: null }));
    mkdirSync(join(root, 'repair-l-1-norecord'), { recursive: true });

    await expect(quarantine.findCommitted('l-1', 'sha256:plan')).resolves.toBeUndefined();
  });
});
