import type { TreeObjectEntry, TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import { listChangedEntries } from '#assessment/application/read-candidate-changes/list-changed-entries/list-changed-entries.ts';

const FILE = 0o100644;
const EXECUTABLE = 0o100755;
const TREE = 0o40000;
const SYMLINK = 0o120000;

const file = (name: string, oid: string, mode = FILE): TreeObjectEntry => ({ name, mode, oid });
const tree = (name: string, oid: string): TreeObjectEntry => ({ name, mode: TREE, oid });

const readerOf = (trees: Record<string, Array<TreeObjectEntry>>) => {
  const readTree = vi.fn(async (oid: string) => trees[oid] ?? []);
  const reader: TreeObjectReader = { readTree, readBlob: vi.fn() };
  return { reader, readTree };
};

describe('listChangedEntries', () => {
  it('returns nothing for the same tree without reading it', async () => {
    const { reader, readTree } = readerOf({});

    await expect(listChangedEntries(reader, 't', 't', '')).resolves.toEqual([]);
    expect(readTree).not.toHaveBeenCalled();
  });

  it('reports added, deleted and modified entries and skips identical ones', async () => {
    const { reader } = readerOf({
      base: [file('same', 's'), file('gone', 'g'), file('edit', 'e1')],
      cand: [file('same', 's'), file('edit', 'e2'), file('new', 'n')],
    });

    const pairs = await listChangedEntries(reader, 'base', 'cand', '');

    expect(pairs).toEqual(
      expect.arrayContaining([
        { path: 'gone', oldEntry: file('gone', 'g'), newEntry: undefined },
        { path: 'edit', oldEntry: file('edit', 'e1'), newEntry: file('edit', 'e2') },
        { path: 'new', oldEntry: undefined, newEntry: file('new', 'n') },
      ]),
    );
    expect(pairs).toHaveLength(3);
  });

  it('reports a mode change with the same object', async () => {
    const { reader } = readerOf({
      base: [file('run.sh', 'x')],
      cand: [file('run.sh', 'x', EXECUTABLE)],
    });

    const pairs = await listChangedEntries(reader, 'base', 'cand', '');

    expect(pairs).toEqual([
      { path: 'run.sh', oldEntry: file('run.sh', 'x'), newEntry: file('run.sh', 'x', EXECUTABLE) },
    ]);
  });
});

describe('listChangedEntries across directories', () => {
  it('recurses into changed subtrees with the path prefix and skips equal ones', async () => {
    const { reader, readTree } = readerOf({
      base: [tree('d', 'd1'), tree('same', 'sd')],
      cand: [tree('d', 'd2'), tree('same', 'sd')],
      d1: [file('a', 'a1')],
      d2: [file('a', 'a2')],
    });

    const pairs = await listChangedEntries(reader, 'base', 'cand', 'root/');

    expect(pairs).toEqual([{ path: 'root/d/a', oldEntry: file('a', 'a1'), newEntry: file('a', 'a2') }]);
    expect(readTree).not.toHaveBeenCalledWith('sd');
  });

  it('lists every file of an added or removed directory', async () => {
    const { reader } = readerOf({
      base: [tree('old', 'o')],
      cand: [tree('fresh', 'f')],
      o: [file('x', 'x1'), tree('deep', 'dp')],
      dp: [file('y', 'y1')],
      f: [file('z', 'z1')],
    });

    const pairs = await listChangedEntries(reader, 'base', 'cand', '');

    expect(pairs.map((pair) => pair.path).sort()).toEqual(['fresh/z', 'old/deep/y', 'old/x']);
  });

  it('treats an absent tree as empty', async () => {
    const { reader, readTree } = readerOf({ cand: [file('a', 'a1')] });

    const pairs = await listChangedEntries(reader, undefined, 'cand', '');

    expect(pairs).toEqual([{ path: 'a', oldEntry: undefined, newEntry: file('a', 'a1') }]);
    expect(readTree).toHaveBeenCalledTimes(1);
  });

  it('reports a file replaced by a directory and a directory replaced by a symlink', async () => {
    const { reader } = readerOf({
      base: [file('p', 'f1'), tree('q', 'q1')],
      cand: [tree('p', 'p1'), file('q', 'l1', SYMLINK)],
      p1: [file('inner', 'i1')],
      q1: [file('inner', 'i2')],
    });

    const pairs = await listChangedEntries(reader, 'base', 'cand', '');

    expect(pairs).toEqual(
      expect.arrayContaining([
        { path: 'p', oldEntry: file('p', 'f1'), newEntry: undefined },
        { path: 'p/inner', oldEntry: undefined, newEntry: file('inner', 'i1') },
        { path: 'q/inner', oldEntry: file('inner', 'i2'), newEntry: undefined },
        { path: 'q', oldEntry: undefined, newEntry: file('q', 'l1', SYMLINK) },
      ]),
    );
    expect(pairs).toHaveLength(4);
  });
});
