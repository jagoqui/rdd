import { loadFileChanges } from '#review-capture/application/context/load-file-changes/load-file-changes.ts';
import { buildFileChanges } from '#review-capture/domain/candidate-context/build-file-changes/build-file-changes.ts';
import { createTarget, createTreeEntry } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { detectRenames } from '#review-capture/domain/candidate-context/detect-renames/detect-renames.ts';
import { entryClass } from '#review-capture/domain/candidate-context/entry-class/entry-class.ts';
import { createAdded } from '#review-capture/domain/patch/patch.mock.ts';

vi.mock('#review-capture/domain/candidate-context/build-file-changes/build-file-changes.ts');
vi.mock('#review-capture/domain/candidate-context/detect-renames/detect-renames.ts');
vi.mock('#review-capture/domain/candidate-context/entry-class/entry-class.ts');

const entry = (path: string, id: string, kind: 'blob' | 'commit' = 'blob') => createTreeEntry({ path, id, kind });

describe('loadFileChanges', () => {
  const target = createTarget({ baseTree: 'base', candidateTree: 'cand' });
  const trees = {
    readChangedEntries: vi.fn(),
    readBlob: vi.fn(async (id: string) => new TextEncoder().encode(id)),
  };

  beforeEach(() => {
    vi.mocked(entryClass).mockImplementation(({ kind }) => (kind === 'commit' ? 'gitlink' : 'regular'));
    vi.mocked(detectRenames).mockReturnValue([]);
    vi.mocked(buildFileChanges).mockReturnValue([createAdded()]);
    trees.readBlob.mockClear();
  });

  it('reads the changed entries of the two trees, loads their blobs and builds the changes', async () => {
    const pairs = [{ path: 'a.ts', before: entry('a.ts', '1'), after: entry('a.ts', '2') }];
    trees.readChangedEntries.mockResolvedValue(pairs);

    const changes = await loadFileChanges({ trees }, target);

    expect(changes).toEqual([createAdded()]);
    expect(trees.readChangedEntries).toHaveBeenCalledWith('base', 'cand');
    const blobs = new Map([
      ['1', new TextEncoder().encode('1')],
      ['2', new TextEncoder().encode('2')],
    ]);
    expect(detectRenames).toHaveBeenCalledWith(pairs, blobs);
    expect(buildFileChanges).toHaveBeenCalledWith(pairs, [], blobs);
  });

  it('reads each distinct blob once and never a gitlink', async () => {
    const shared = entry('b.ts', 'S');
    trees.readChangedEntries.mockResolvedValue([
      { path: 'a.ts', after: shared },
      { path: 'b.ts', before: shared },
      { path: 'sub', after: entry('sub', 'G', 'commit') },
    ]);

    await loadFileChanges({ trees }, target);

    expect(trees.readBlob).toHaveBeenCalledTimes(1);
    expect(trees.readBlob).toHaveBeenCalledWith('S');
  });

  it('lets a failed tree or blob read reject', async () => {
    trees.readChangedEntries.mockRejectedValue(new Error('unreadable'));

    await expect(loadFileChanges({ trees }, target)).rejects.toThrow('unreadable');
  });
});
