import { compareTreeEntries } from '#snapshot/domain/candidate-tree/compare-tree-entries/compare-tree-entries.ts';
import type { TreeEntry } from '#snapshot/domain/git-object/git-object.model.ts';

const file = (name: string, oid: string, mode = 0o100644): TreeEntry => ({ name, mode, oid });
const tree = (name: string, oid: string): TreeEntry => ({ name, mode: 0o40000, oid });

describe('compareTreeEntries', () => {
  it('reports changed, added and removed leaves once, under the prefix', () => {
    const comparison = compareTreeEntries(
      [file('same', '1'), file('edited', '1'), file('removed', '1'), file('chmod', '1')],
      [file('same', '1'), file('edited', '2'), file('added', '1'), file('chmod', '1', 0o100755)],
      'dir/',
    );

    expect(comparison.changedLeaves).toEqual(['dir/edited', 'dir/removed', 'dir/chmod', 'dir/added']);
    expect(comparison.nestedPairs).toEqual([]);
  });

  it('descends into trees on either side, including a leaf replaced by a tree', () => {
    const comparison = compareTreeEntries(
      [tree('kept', 'a'), tree('gone', 'b'), file('swap', 'c'), tree('same', 's')],
      [tree('kept', 'a2'), tree('swap', 'd'), tree('new', 'e'), tree('same', 's')],
      '',
    );

    expect(comparison.changedLeaves).toEqual(['swap']);
    expect(comparison.nestedPairs).toEqual([
      { baseOid: 'a', candidateOid: 'a2', prefix: 'kept/' },
      { baseOid: 'b', candidateOid: undefined, prefix: 'gone/' },
      { baseOid: undefined, candidateOid: 'd', prefix: 'swap/' },
      { baseOid: undefined, candidateOid: 'e', prefix: 'new/' },
    ]);
  });
});
