import { diffTrees } from '#snapshot/application/diff-trees/diff-trees.ts';
import type { TreeDiff } from '#snapshot/application/diff-trees/tree-diff.model.ts';
import { compareTreeEntries } from '#snapshot/domain/candidate-tree/compare-tree-entries/compare-tree-entries.ts';
import { decodeTree } from '#snapshot/domain/git-object/decode-tree/decode-tree.ts';
import { createObjectDatabaseMock } from '#testing/mocks/object-database.mock.ts';

vi.mock('#snapshot/domain/candidate-tree/compare-tree-entries/compare-tree-entries.ts');
vi.mock('#snapshot/domain/git-object/decode-tree/decode-tree.ts');

const emptyDiff = (): TreeDiff => ({ changed: [], treesToWrite: new Set() });
const builtEntry = { name: 'built', mode: 0o100644, oid: 'b' };
const storedEntry = { name: 'stored', mode: 0o100644, oid: 's' };

describe('diffTrees', () => {
  it('stops at identical trees', async () => {
    const diff = emptyDiff();

    await diffTrees({ objects: createObjectDatabaseMock(), built: new Map() }, 't', 't', '', diff);

    expect(diff).toEqual(emptyDiff());
    expect(compareTreeEntries).not.toHaveBeenCalled();
  });

  it('reads built trees from memory and base trees from the object store, then recurses', async () => {
    const objects = createObjectDatabaseMock();
    objects.readTree.mockResolvedValue([storedEntry]);
    vi.mocked(decodeTree).mockReturnValue([builtEntry]);
    vi.mocked(compareTreeEntries)
      .mockReturnValueOnce({
        changedLeaves: ['a'],
        nestedPairs: [{ baseOid: 'base-sub', candidateOid: undefined, prefix: 'd/' }],
      })
      .mockReturnValueOnce({ changedLeaves: ['d/x'], nestedPairs: [] });
    const diff = emptyDiff();

    await diffTrees({ objects, built: new Map([['root', new Uint8Array([1])]]) }, 'base', 'root', '', diff);

    expect(compareTreeEntries).toHaveBeenNthCalledWith(1, [storedEntry], [builtEntry], '');
    expect(compareTreeEntries).toHaveBeenNthCalledWith(2, [storedEntry], [], 'd/');
    expect(objects.readTree.mock.calls).toEqual([['base'], ['base-sub']]);
    expect(diff.changed).toEqual(['a', 'd/x']);
    expect([...diff.treesToWrite]).toEqual(['root']);
  });
});
