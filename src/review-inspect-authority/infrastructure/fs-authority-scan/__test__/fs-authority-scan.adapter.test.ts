import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { scanAuthorityRoot } from '#review-inspect-authority/infrastructure/fs-authority-scan/fs-authority-scan.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

const roots: Array<string> = [];
const intact = (bytes: Uint8Array): string | undefined => {
  const text = new TextDecoder().decode(bytes);
  return text.startsWith('{"ok"') ? text.trim() : undefined;
};

const newRoot = (): string => {
  const root = mkdtempSync(join(tmpdir(), 'rdd-scan-'));
  roots.push(root);
  return root;
};

afterAll(() => {
  for (const root of roots) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe('scanAuthorityRoot', () => {
  it('returns nothing when the store was never created', async () => {
    await expect(scanAuthorityRoot(createNodeRepositoryFs(), join(newRoot(), 'absent'), intact)).resolves.toEqual([]);
  });

  it('classifies empty, damaged and stray entries, ignores the lock file and writes nothing', async () => {
    const root = newRoot();
    const version = join(root, 'v2');
    mkdirSync(join(version, 'no-record'), { recursive: true });
    mkdirSync(join(version, 'bad-json'), { recursive: true });
    writeFileSync(join(version, 'bad-json', 'review-state.json'), '{broken\n');
    mkdirSync(join(version, 'unreadable'), { recursive: true });
    mkdirSync(join(version, 'unreadable', 'review-state.json'));
    writeFileSync(join(version, 'LOCK'), '');
    writeFileSync(join(version, 'stray.txt'), 'x');

    const entries = await scanAuthorityRoot(createNodeRepositoryFs(), root, intact);

    expect(entries.toSorted((a, b) => a.name.localeCompare(b.name))).toEqual([
      { name: 'bad-json', state: 'malformed' },
      { name: 'no-record', state: 'missing' },
      { name: 'stray.txt', state: 'foreign' },
      { name: 'unreadable', state: 'unreadable' },
    ]);
  });

  it('hands the decoded record of a loaded entry back with its state', async () => {
    const root = newRoot();
    mkdirSync(join(root, 'v2', 'fine'), { recursive: true });
    writeFileSync(join(root, 'v2', 'fine', 'review-state.json'), '{"ok":1}\n');

    await expect(scanAuthorityRoot(createNodeRepositoryFs(), root, intact)).resolves.toEqual([
      { name: 'fine', state: 'loaded', record: '{"ok":1}' },
    ]);
  });

  it('skips an entry that vanished between the listing and its stat', async () => {
    const root = newRoot();
    mkdirSync(join(root, 'v2', 'kept'), { recursive: true });
    const real = createNodeRepositoryFs();
    const racing = {
      ...real,
      readdir: async (path: string) => [...(await real.readdir(path)), 'ghost'],
    };

    await expect(scanAuthorityRoot(racing, root, intact)).resolves.toEqual([{ name: 'kept', state: 'missing' }]);
  });
});
