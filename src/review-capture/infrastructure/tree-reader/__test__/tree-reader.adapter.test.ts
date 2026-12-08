import { comparePaths } from '#review-capture/domain/candidate-context/compare-paths/compare-paths.ts';
import { listChangedPairs } from '#review-capture/infrastructure/tree-reader/list-changed-pairs/list-changed-pairs.ts';
import { createTreeReader } from '#review-capture/infrastructure/tree-reader/tree-reader.adapter.ts';

vi.mock('#review-capture/domain/candidate-context/compare-paths/compare-paths.ts');
vi.mock('#review-capture/infrastructure/tree-reader/list-changed-pairs/list-changed-pairs.ts');

const source = { read: vi.fn(), readTree: vi.fn() };

describe('createTreeReader', () => {
  beforeEach(() => {
    vi.mocked(comparePaths).mockImplementation((left, right) => left.localeCompare(right));
  });

  it('lists the changed pairs of the two trees sorted by path', async () => {
    vi.mocked(listChangedPairs).mockResolvedValue([{ path: 'b' }, { path: 'a' }, { path: 'c' }]);

    await expect(createTreeReader(source).readChangedEntries('base', 'cand')).resolves.toEqual([
      { path: 'a' },
      { path: 'b' },
      { path: 'c' },
    ]);
    expect(listChangedPairs).toHaveBeenCalledWith(source, 'base', 'cand', '');
  });

  it('reads a blob as its content bytes', async () => {
    const content = new TextEncoder().encode('data');
    source.read.mockResolvedValue({ content });

    await expect(createTreeReader(source).readBlob('oid')).resolves.toBe(content);
    expect(source.read).toHaveBeenCalledWith('oid');
  });
});
