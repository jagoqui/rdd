import { loadFileChanges } from '#review-capture/application/context/load-file-changes/load-file-changes.ts';
import { buildFileChanges } from '#review-capture/domain/candidate-context/build-file-changes/build-file-changes.ts';
import { createTarget, createTreeEntry } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { detectRenames } from '#review-capture/domain/candidate-context/detect-renames/detect-renames.ts';
import { entryClass } from '#review-capture/domain/candidate-context/entry-class/entry-class.ts';
import { pairTreeEntries } from '#review-capture/domain/candidate-context/pair-tree-entries/pair-tree-entries.ts';
import { createAdded } from '#review-capture/domain/patch/patch.mock.ts';

vi.mock('#review-capture/domain/candidate-context/build-file-changes/build-file-changes.ts');
vi.mock('#review-capture/domain/candidate-context/detect-renames/detect-renames.ts');
vi.mock('#review-capture/domain/candidate-context/entry-class/entry-class.ts');
vi.mock('#review-capture/domain/candidate-context/pair-tree-entries/pair-tree-entries.ts');

const entry = (path: string, id: string, kind: 'blob' | 'tree' | 'commit' = 'blob') =>
  createTreeEntry({ path, id, kind });

describe('loadFileChanges', () => {
  const target = createTarget({ baseTree: 'base', candidateTree: 'cand' });
  const trees = {
    readTree: vi.fn(),
    readBlob: vi.fn(async (id: string) => new TextEncoder().encode(id)),
  };

  beforeEach(() => {
    vi.mocked(entryClass).mockImplementation(({ kind }) => (kind === 'commit' ? 'gitlink' : 'regular'));
    vi.mocked(detectRenames).mockReturnValue([]);
    vi.mocked(buildFileChanges).mockReturnValue([createAdded()]);
  });

  it('pairs the two trees without their directory entries and builds the changes', async () => {
    const baseFile = entry('a.ts', '1');
    const candidateFile = entry('a.ts', '2');
    trees.readTree.mockImplementation(async (id: string) =>
      id === 'base' ? [baseFile, entry('src', 'T', 'tree')] : [candidateFile, entry('src', 'U', 'tree')],
    );
    const pairs = [{ path: 'a.ts', before: baseFile, after: candidateFile }];
    vi.mocked(pairTreeEntries).mockReturnValue(pairs);

    const changes = await loadFileChanges({ trees }, target);

    expect(changes).toEqual([createAdded()]);
    expect(vi.mocked(pairTreeEntries).mock.calls[0]).toEqual([
      new Map([['a.ts', baseFile]]),
      new Map([['a.ts', candidateFile]]),
    ]);
    expect(detectRenames).toHaveBeenCalledWith(
      pairs,
      new Map([
        ['1', new TextEncoder().encode('1')],
        ['2', new TextEncoder().encode('2')],
      ]),
    );
    expect(buildFileChanges).toHaveBeenCalledWith(pairs, [], expect.any(Map));
  });

  it('reads each distinct blob once and never a gitlink', async () => {
    trees.readBlob.mockClear();
    trees.readTree.mockResolvedValue([]);
    const shared = entry('b.ts', 'S');
    vi.mocked(pairTreeEntries).mockReturnValue([
      { path: 'a.ts', after: shared },
      { path: 'b.ts', before: shared },
      { path: 'sub', after: entry('sub', 'G', 'commit') },
    ]);

    await loadFileChanges({ trees }, target);

    expect(trees.readBlob).toHaveBeenCalledTimes(1);
    expect(trees.readBlob).toHaveBeenCalledWith('S');
  });

  it('lets a failed tree or blob read reject', async () => {
    trees.readTree.mockRejectedValue(new Error('unreadable'));

    await expect(loadFileChanges({ trees }, target)).rejects.toThrow('unreadable');
  });
});
