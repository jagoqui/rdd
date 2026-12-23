import { inspectAuthority } from '#review-inspect-authority/application/inspect-authority/inspect-authority.use-case.ts';
import type { ScannedEntry } from '#review-inspect-authority/application/ports/authority-scan.port.ts';

const inspect = (entries: ReadonlyArray<ScannedEntry>) =>
  inspectAuthority({ repositoryRoot: '/repo', scan: async () => entries });

describe('inspectAuthority', () => {
  it('reports an empty store as complete and valid with every list present and empty', async () => {
    await expect(inspect([])).resolves.toEqual({
      schema: 'rdd.review-authority-inspection/v1',
      operation: 'review/inspect-authority',
      repository_root: '/repo',
      complete: true,
      valid: true,
      totals: {
        compact_entries: 0,
        loaded_entries: 0,
        edges: 0,
        valid_edges: 0,
        invalid_edges: 0,
        entry_diagnostics: 0,
      },
      edges: [],
      entry_diagnostics: [],
      sanctioned_exits: [],
    });
  });

  it('counts loaded entries and names each damaged one with its problem, sorted by lineage', async () => {
    const wire = await inspect([
      { name: 'zeta', state: 'malformed' },
      { name: 'alpha', state: 'loaded' },
      { name: 'mid', state: 'missing' },
      { name: 'beta', state: 'unreadable' },
      { name: 'stray.txt', state: 'foreign' },
    ]);

    expect(wire.totals).toEqual({
      compact_entries: 4,
      loaded_entries: 1,
      edges: 0,
      valid_edges: 0,
      invalid_edges: 0,
      entry_diagnostics: 4,
    });
    expect(wire.entry_diagnostics).toEqual([
      { lineage_id: 'beta', problem: 'unreadable_compact_state' },
      { lineage_id: 'mid', problem: 'missing_compact_state' },
      { lineage_id: 'stray.txt', problem: 'unexpected_authority_root_entry' },
      { lineage_id: 'zeta', problem: 'malformed_compact_state' },
    ]);
  });

  it('does not treat a damaged entry as an invalid store: only an invalid recovery edge does', async () => {
    await expect(inspect([{ name: 'bad', state: 'malformed' }])).resolves.toMatchObject({
      complete: true,
      valid: true,
    });
  });

  it('gives the same report for the same entries in any order', async () => {
    const entries: ReadonlyArray<ScannedEntry> = [
      { name: 'b', state: 'malformed' },
      { name: 'a', state: 'missing' },
    ];

    expect(await inspect(entries)).toEqual(await inspect(entries.toReversed()));
  });
});

describe('inspectAuthority: recovery edges', () => {
  const record = (lineage: string, recovery?: { predecessor: string; revision: string }): ScannedEntry => ({
    name: lineage,
    state: 'loaded',
    record: {
      lineage,
      revision: `rev-${lineage}`,
      targetIdentity: `id-${lineage}`,
      candidateTree: `tree-${lineage}`,
      ...(recovery === undefined
        ? {}
        : {
            recovery: {
              predecessorLineage: recovery.predecessor,
              predecessorRevision: recovery.revision,
              disposition: 'escalated',
            },
          }),
    },
  });

  it('counts a sound edge as valid and keeps the store valid', async () => {
    const wire = await inspect([record('pred'), record('succ', { predecessor: 'pred', revision: 'rev-pred' })]);

    expect(wire).toMatchObject({
      valid: true,
      totals: { edges: 1, valid_edges: 1, invalid_edges: 0 },
      sanctioned_exits: [],
    });
    expect(wire.edges).toHaveLength(1);
  });

  it('makes the store invalid and offers abandon when an edge is broken', async () => {
    const wire = await inspect([record('succ', { predecessor: 'ghost', revision: 'rev-ghost' })]);

    expect(wire).toMatchObject({
      complete: true,
      valid: false,
      totals: { edges: 1, valid_edges: 0, invalid_edges: 1 },
      sanctioned_exits: [{ successor_lineage_id: 'succ', operation: 'review abandon' }],
    });
  });
});
