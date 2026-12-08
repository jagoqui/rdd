import { listChangedPairs } from '#review-capture/infrastructure/tree-reader/list-changed-pairs/list-changed-pairs.ts';
import type { TreeObjectEntry } from '#review-capture/infrastructure/tree-reader/tree-reader.model.ts';

const FILE = 0o100644;
const EXEC = 0o100755;
const TREE = 0o40000;
const GITLINK = 0o160000;

const entry = (name: string, mode: number, oid: string): TreeObjectEntry => ({ name, mode, oid });

const sourceOf = (trees: Readonly<Record<string, ReadonlyArray<TreeObjectEntry>>>) => ({
  read: vi.fn(),
  readTree: vi.fn(async (oid: string) => trees[oid] ?? []),
});

describe('listChangedPairs', () => {
  it('is empty for the same tree and never reads it', async () => {
    const source = sourceOf({});

    await expect(listChangedPairs(source, 'T', 'T', '')).resolves.toEqual([]);
    expect(source.readTree).not.toHaveBeenCalled();
  });

  it('pairs added, deleted and modified leaves with octal modes and skips unchanged ones', async () => {
    const source = sourceOf({
      base: [entry('same', FILE, 's'), entry('mod', FILE, '1'), entry('gone', FILE, 'g')],
      cand: [entry('same', FILE, 's'), entry('mod', FILE, '2'), entry('new', EXEC, 'n')],
    });

    const pairs = await listChangedPairs(source, 'base', 'cand', '');

    expect(pairs).toEqual(
      expect.arrayContaining([
        {
          path: 'mod',
          before: { path: 'mod', mode: '100644', kind: 'blob', id: '1' },
          after: { path: 'mod', mode: '100644', kind: 'blob', id: '2' },
        },
        { path: 'gone', before: { path: 'gone', mode: '100644', kind: 'blob', id: 'g' } },
        { path: 'new', after: { path: 'new', mode: '100755', kind: 'blob', id: 'n' } },
      ]),
    );
    expect(pairs).toHaveLength(3);
  });

  it('reports a mode change of the same blob', async () => {
    const source = sourceOf({ base: [entry('run', FILE, 'x')], cand: [entry('run', EXEC, 'x')] });

    await expect(listChangedPairs(source, 'base', 'cand', '')).resolves.toEqual([
      {
        path: 'run',
        before: { path: 'run', mode: '100644', kind: 'blob', id: 'x' },
        after: { path: 'run', mode: '100755', kind: 'blob', id: 'x' },
      },
    ]);
  });
});

describe('listChangedPairs across directories', () => {
  it('descends into changed directories only and prefixes the paths', async () => {
    const source = sourceOf({
      base: [entry('src', TREE, 'ts1'), entry('doc', TREE, 'same')],
      cand: [entry('src', TREE, 'ts2'), entry('doc', TREE, 'same')],
      ts1: [entry('a.ts', FILE, '1')],
      ts2: [entry('a.ts', FILE, '2')],
    });

    const pairs = await listChangedPairs(source, 'base', 'cand', '');

    expect(pairs.map(({ path }) => path)).toEqual(['src/a.ts']);
    expect(source.readTree).not.toHaveBeenCalledWith('same');
  });

  it('lists every file of a directory that appears or disappears', async () => {
    const source = sourceOf({
      base: [entry('old', TREE, 'o')],
      cand: [entry('new', TREE, 'n')],
      o: [entry('x', FILE, '1'), entry('deep', TREE, 'od')],
      od: [entry('y', FILE, '2')],
      n: [entry('z', FILE, '3')],
    });

    const pairs = await listChangedPairs(source, 'base', 'cand', '');

    expect(pairs.map(({ path }) => path).sort()).toEqual(['new/z', 'old/deep/y', 'old/x']);
  });

  it('turns a file into a directory as a deletion plus the new files', async () => {
    const source = sourceOf({
      base: [entry('swap', FILE, 'f')],
      cand: [entry('swap', TREE, 'd')],
      d: [entry('inner', FILE, 'i')],
    });

    const pairs = await listChangedPairs(source, 'base', 'cand', '');

    expect(pairs).toEqual([
      { path: 'swap', before: { path: 'swap', mode: '100644', kind: 'blob', id: 'f' } },
      { path: 'swap/inner', after: { path: 'swap/inner', mode: '100644', kind: 'blob', id: 'i' } },
    ]);
  });

  it('kinds a gitlink as a commit entry', async () => {
    const source = sourceOf({ base: [entry('sub', GITLINK, 'c1')], cand: [entry('sub', GITLINK, 'c2')] });

    const [pair] = await listChangedPairs(source, 'base', 'cand', '');

    expect(pair).toMatchObject({
      before: { kind: 'commit', mode: '160000' },
      after: { kind: 'commit', mode: '160000' },
    });
  });

  it('starts from an empty side when a tree is missing', async () => {
    const source = sourceOf({ cand: [entry('a', FILE, '1')] });

    await expect(listChangedPairs(source, undefined, 'cand', 'p/')).resolves.toEqual([
      { path: 'p/a', after: { path: 'p/a', mode: '100644', kind: 'blob', id: '1' } },
    ]);
  });
});
