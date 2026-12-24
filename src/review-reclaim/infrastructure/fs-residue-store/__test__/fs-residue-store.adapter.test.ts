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

import { createFsResidueStore } from '#review-reclaim/infrastructure/fs-residue-store/fs-residue-store.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

const roots: Array<string> = [];

const newStore = () => {
  const reviewTransactionsDir = mkdtempSync(join(tmpdir(), 'rdd-residue-'));
  roots.push(reviewTransactionsDir);
  const fs = createNodeRepositoryFs();
  return { reviewTransactionsDir, fs, store: createFsResidueStore({ fs, reviewTransactionsDir }) };
};

const request = { lineage: 'l-1', reason: 'crash', actor: 'me' };
const AT = '2026-12-23T10:00:00.000Z';

afterAll(() => {
  for (const root of roots) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe('createFsResidueStore', () => {
  it('reports a missing lineage as undefined and lists entries by kind', async () => {
    const { reviewTransactionsDir, store } = newStore();
    await expect(store.inspect('l-1')).resolves.toBeUndefined();
    const source = join(reviewTransactionsDir, 'v2', 'l-1');
    mkdirSync(join(source, 'sub'), { recursive: true });
    writeFileSync(join(source, 'stray'), 'x');
    symlinkSync('stray', join(source, 'link'));

    const entries = await store.inspect('l-1');

    expect(entries).toEqual(
      expect.arrayContaining([
        { name: 'sub', kind: 'directory' },
        { name: 'stray', kind: 'file' },
        { name: 'link', kind: 'symlink' },
      ]),
    );
  });
});

describe('createFsResidueStore inspection', () => {
  it('never follows a symlink or a file standing in for the lineage directory', async () => {
    const { reviewTransactionsDir, store } = newStore();
    const outside = mkdtempSync(join(tmpdir(), 'rdd-outside-'));
    roots.push(outside);
    writeFileSync(join(outside, 'stray'), 'x');
    mkdirSync(join(reviewTransactionsDir, 'v2'), { recursive: true });
    symlinkSync(outside, join(reviewTransactionsDir, 'v2', 'linked'));
    writeFileSync(join(reviewTransactionsDir, 'v2', 'plain'), 'x');

    await expect(store.inspect('linked')).resolves.toEqual([{ name: 'linked', kind: 'other' }]);
    await expect(store.inspect('plain')).resolves.toEqual([{ name: 'plain', kind: 'other' }]);
  });

  it('treats an entry that vanishes between listing and stat as other', async () => {
    const { reviewTransactionsDir, fs } = newStore();
    const source = join(reviewTransactionsDir, 'v2', 'l-1');
    mkdirSync(source, { recursive: true });
    writeFileSync(join(source, 'gone'), 'x');
    const racing = {
      ...fs,
      lstat: async (path: string) => (path.endsWith('gone') ? undefined : fs.lstat(path)),
    };

    await expect(createFsResidueStore({ fs: racing, reviewTransactionsDir }).inspect('l-1')).resolves.toEqual([
      { name: 'gone', kind: 'other' },
    ]);
  });

  it('copies the residue byte for byte, removes the source and commits the record', async () => {
    const { reviewTransactionsDir, store } = newStore();
    const source = join(reviewTransactionsDir, 'v2', 'l-1');
    mkdirSync(source, { recursive: true });
    writeFileSync(join(source, 'stray'), Buffer.from([0, 1, 2, 255]));

    const quarantine = await store.quarantine(request, ['stray'], AT);

    expect(quarantine).toBe(join(reviewTransactionsDir, 'quarantine', 'l-1-20261223T100000000Z'));
    expect(existsSync(source)).toBe(false);
    expect([...readFileSync(join(quarantine, 'residue', 'stray'))]).toEqual([0, 1, 2, 255]);
    expect(JSON.parse(readFileSync(join(quarantine, 'reclaim-record.json'), 'utf8'))).toEqual({
      schema: 'rdd.review-reclaim-record/v1',
      status: 'committed',
      lineage_id: 'l-1',
      reason: 'crash',
      actor: 'me',
      reclaimed_at: AT,
      source_path: source,
      quarantine_path: quarantine,
      residue: ['stray'],
    });
  });

  it('quarantines an empty directory and keeps earlier quarantines', async () => {
    const { reviewTransactionsDir, store } = newStore();
    mkdirSync(join(reviewTransactionsDir, 'v2', 'l-1'), { recursive: true });
    mkdirSync(join(reviewTransactionsDir, 'quarantine', 'older'), { recursive: true });

    await store.quarantine(request, [], AT);

    expect(readdirSync(join(reviewTransactionsDir, 'quarantine')).sort()).toHaveLength(2);
  });
});

describe('createFsResidueStore refusals', () => {
  it('refuses a quarantine root that is not a plain directory and moves nothing', async () => {
    const { reviewTransactionsDir, store } = newStore();
    const source = join(reviewTransactionsDir, 'v2', 'l-1');
    mkdirSync(source, { recursive: true });
    writeFileSync(join(reviewTransactionsDir, 'elsewhere'), 'x');
    symlinkSync('elsewhere', join(reviewTransactionsDir, 'quarantine'));

    await expect(store.quarantine(request, [], AT)).rejects.toThrow('quarantine root is not a plain directory');
    expect(existsSync(source)).toBe(true);
  });

  it('never overwrites an existing quarantine directory', async () => {
    const { reviewTransactionsDir, store } = newStore();
    mkdirSync(join(reviewTransactionsDir, 'v2', 'l-1'), { recursive: true });
    mkdirSync(join(reviewTransactionsDir, 'quarantine', 'l-1-20261223T100000000Z'), { recursive: true });

    await expect(store.quarantine(request, [], AT)).rejects.toThrow('quarantine directory already exists');
    expect(existsSync(join(reviewTransactionsDir, 'v2', 'l-1'))).toBe(true);
  });
});
