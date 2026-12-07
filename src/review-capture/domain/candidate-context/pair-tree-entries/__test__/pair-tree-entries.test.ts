import { createTreeEntry } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { comparePaths } from '#review-capture/domain/candidate-context/compare-paths/compare-paths.ts';
import { pairTreeEntries } from '#review-capture/domain/candidate-context/pair-tree-entries/pair-tree-entries.ts';

vi.mock('#review-capture/domain/candidate-context/compare-paths/compare-paths.ts');

const entries = (...list: ReadonlyArray<ReturnType<typeof createTreeEntry>>) =>
  new Map(list.map((entry) => [entry.path, entry]));

describe('pairTreeEntries', () => {
  beforeEach(() => {
    vi.mocked(comparePaths).mockImplementation((a, b) => a.localeCompare(b));
  });

  it('pairs added, modified and deleted paths in path order and skips unchanged ones', () => {
    const same = createTreeEntry({ path: 'same', id: '1' });
    const before = createTreeEntry({ path: 'b', id: '2' });
    const after = createTreeEntry({ path: 'b', id: '9' });
    const gone = createTreeEntry({ path: 'c', id: '3' });
    const fresh = createTreeEntry({ path: 'a', id: '4' });

    expect(pairTreeEntries(entries(same, before, gone), entries(fresh, after, same))).toEqual([
      { path: 'a', after: fresh },
      { path: 'b', before, after },
      { path: 'c', before: gone },
    ]);
  });

  it('reports a mode change with the same id', () => {
    const before = createTreeEntry({ path: 'run.sh', mode: '100644' });
    const after = createTreeEntry({ path: 'run.sh', mode: '100755' });

    expect(pairTreeEntries(entries(before), entries(after))).toEqual([{ path: 'run.sh', before, after }]);
  });

  it('is empty for identical trees', () => {
    const entry = createTreeEntry();

    expect(pairTreeEntries(entries(entry), entries(entry))).toEqual([]);
  });
});
