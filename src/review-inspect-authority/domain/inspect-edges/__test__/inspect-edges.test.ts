import type { InspectedRecord } from '#review-inspect-authority/domain/inspect-edges/inspect-edges.model.ts';
import { inspectEdges, sanctionedExits } from '#review-inspect-authority/domain/inspect-edges/inspect-edges.ts';

const plain = (
  lineage: string,
  targetIdentity = `id-${lineage}`,
  candidateTree = `tree-${lineage}`,
): InspectedRecord => ({
  lineage,
  revision: `rev-${lineage}`,
  targetIdentity,
  candidateTree,
});

const recovered = (
  lineage: string,
  predecessor: string,
  disposition = 'escalated',
  recordedRevision = `rev-${predecessor}`,
): InspectedRecord => ({
  ...plain(lineage),
  recovery: { predecessorLineage: predecessor, predecessorRevision: recordedRevision, disposition },
});

describe('inspectEdges', () => {
  it('reports no edge for a store without recovery provenance', () => {
    expect(inspectEdges([plain('a'), plain('b')])).toEqual([]);
  });

  it('reports a sound recovery edge as valid with both revisions', () => {
    expect(inspectEdges([plain('pred'), recovered('succ', 'pred')])).toEqual([
      {
        predecessor_lineage_id: 'pred',
        recorded_predecessor_revision: 'rev-pred',
        observed_predecessor_revision: 'rev-pred',
        successor_lineage_id: 'succ',
        successor_revision: 'rev-succ',
        valid: true,
        anomaly_classes: [],
        problems: [],
      },
    ]);
  });

  it('flags a missing predecessor with an empty observed revision', () => {
    expect(inspectEdges([recovered('succ', 'ghost')])).toMatchObject([
      { observed_predecessor_revision: '', valid: false, problems: ['missing predecessor'] },
    ]);
  });

  it('flags a predecessor whose revision is no longer the recorded one', () => {
    expect(inspectEdges([plain('pred'), recovered('succ', 'pred', 'escalated', 'rev-old')])).toMatchObject([
      {
        recorded_predecessor_revision: 'rev-old',
        observed_predecessor_revision: 'rev-pred',
        problems: ['predecessor revision changed'],
      },
    ]);
  });

  it.each([
    ['an escalated recovery over the same identity', 'escalated', 'id-pred', 'tree-new'],
    ['an escalated recovery over the same tree', 'escalated', 'id-new', 'tree-pred'],
    ['a scope_changed recovery over the same identity', 'scope_changed', 'id-pred', 'tree-new'],
  ])('flags %s as an unchanged target', (_label, disposition, identity, tree) => {
    const successor = { ...recovered('succ', 'pred', disposition), targetIdentity: identity, candidateTree: tree };

    expect(inspectEdges([plain('pred'), successor])).toMatchObject([{ problems: ['recovery target unchanged'] }]);
  });

  it.each([
    ['an invalidated recovery over the same target', 'invalidated', 'id-pred', 'tree-pred'],
    ['a scope_changed recovery that moved only the tree', 'scope_changed', 'id-new', 'tree-pred'],
  ])('accepts %s', (_label, disposition, identity, tree) => {
    const successor = { ...recovered('succ', 'pred', disposition), targetIdentity: identity, candidateTree: tree };

    expect(inspectEdges([plain('pred'), successor])).toMatchObject([{ valid: true, problems: [] }]);
  });
});

describe('inspectEdges: graph problems', () => {
  it('marks every sibling of a fork, sorted by predecessor then successor', () => {
    const edges = inspectEdges([plain('pred'), recovered('s2', 'pred'), recovered('s1', 'pred')]);

    expect(edges.map(({ successor_lineage_id }) => successor_lineage_id)).toEqual(['s1', 's2']);
    expect(edges.every(({ valid, problems }) => !valid && problems.includes('recovery fork'))).toBe(true);
  });

  it('orders edges of one predecessor by the revision each recorded before the successor id', () => {
    const edges = inspectEdges([
      plain('pred'),
      recovered('s-a', 'pred', 'escalated', 'rev-2'),
      recovered('s-b', 'pred', 'escalated', 'rev-1'),
    ]);

    expect(edges.map(({ successor_lineage_id }) => successor_lineage_id)).toEqual(['s-b', 's-a']);
  });

  it('marks the edges on a cycle and leaves an edge that only leads into it out of the loop', () => {
    const edges = inspectEdges([recovered('a', 'b'), recovered('b', 'a'), recovered('tail', 'a')]);

    const problems = new Map(edges.map((edge) => [edge.successor_lineage_id, edge.problems]));
    expect(problems.get('a')).toContain('recovery cycle');
    expect(problems.get('b')).toContain('recovery cycle');
    expect(problems.get('tail')).not.toContain('recovery cycle');
  });

  it('walks a long chain once without calling it a cycle', () => {
    const chain = [plain('a'), recovered('b', 'a'), recovered('c', 'b'), recovered('d', 'c')];

    expect(inspectEdges(chain).every(({ valid }) => valid)).toBe(true);
  });
});

describe('sanctionedExits', () => {
  it('offers abandon for the successor of each invalid edge only', () => {
    const edges = inspectEdges([plain('pred'), recovered('good', 'pred', 'invalidated'), recovered('bad', 'ghost')]);

    expect(sanctionedExits(edges)).toEqual([{ successor_lineage_id: 'bad', operation: 'review abandon' }]);
  });
});
