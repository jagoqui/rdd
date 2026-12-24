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
