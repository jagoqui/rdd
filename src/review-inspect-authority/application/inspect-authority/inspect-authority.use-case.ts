import type { AuthorityScan, ScannedEntry } from '#review-inspect-authority/application/ports/authority-scan.port.ts';
import {
  AUTHORITY_INSPECTION_SCHEMA_ID,
  ENTRY_PROBLEMS,
  INSPECT_AUTHORITY_OPERATION_ID,
} from '#review-inspect-authority/domain/authority-inspection-wire/authority-inspection-wire.constants.ts';
import type {
  AuthorityInspectionWire,
  EntryDiagnostic,
} from '#review-inspect-authority/domain/authority-inspection-wire/authority-inspection-wire.model.ts';
import { inspectEdges, sanctionedExits } from '#review-inspect-authority/domain/inspect-edges/inspect-edges.ts';

const compareNames = (left: EntryDiagnostic, right: EntryDiagnostic): number =>
  left.lineage_id < right.lineage_id ? -1 : Number(left.lineage_id > right.lineage_id);

const toDiagnostic = ({ name, state }: ScannedEntry): EntryDiagnostic | undefined =>
  state === 'loaded' ? undefined : { lineage_id: name, problem: ENTRY_PROBLEMS[state] };

// Read-only by construction: the port exposes no write and no lock. A damaged entry is a finding, never a failure; only
// an invalid recovery edge makes the store invalid.
export const inspectAuthority = async ({ repositoryRoot, scan }: AuthorityScan): Promise<AuthorityInspectionWire> => {
  const entries = await scan();
  const diagnostics = entries
    .map(toDiagnostic)
    .filter((diagnostic) => diagnostic !== undefined)
    .toSorted(compareNames);
  const compact = entries.filter(({ state }) => state !== 'foreign');
  const edges = inspectEdges(entries.flatMap(({ record }) => (record === undefined ? [] : [record])));
  const validEdges = edges.filter(({ valid }) => valid).length;
  return {
    schema: AUTHORITY_INSPECTION_SCHEMA_ID,
    operation: INSPECT_AUTHORITY_OPERATION_ID,
    repository_root: repositoryRoot,
    complete: true,
    valid: validEdges === edges.length,
    totals: {
      compact_entries: compact.length,
      loaded_entries: entries.filter(({ state }) => state === 'loaded').length,
      edges: edges.length,
      valid_edges: validEdges,
      invalid_edges: edges.length - validEdges,
      entry_diagnostics: diagnostics.length,
    },
    edges,
    entry_diagnostics: diagnostics,
    sanctioned_exits: sanctionedExits(edges),
  };
};
