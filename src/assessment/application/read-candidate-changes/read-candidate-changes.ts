import type { TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import { buildCandidateChange } from '#assessment/application/read-candidate-changes/build-candidate-change/build-candidate-change.ts';
import type { CandidateChange } from '#assessment/application/read-candidate-changes/candidate-change.model.ts';
import { listChangedEntries } from '#assessment/application/read-candidate-changes/list-changed-entries/list-changed-entries.ts';
import { mapInBatches } from '#assessment/application/read-candidate-changes/map-in-batches/map-in-batches.ts';
import { BLOB_READ_BATCH_SIZE } from '#assessment/application/read-candidate-changes/read-candidate-changes.constants.ts';

const byPath = (left: CandidateChange, right: CandidateChange): number =>
  Buffer.compare(Buffer.from(left.stat.path), Buffer.from(right.stat.path));

export const readCandidateChanges = async (
  reader: TreeObjectReader,
  baseTree: string,
  candidateTree: string,
): Promise<ReadonlyArray<CandidateChange>> => {
  const pairs = await listChangedEntries(reader, baseTree, candidateTree, '');
  const changes = await mapInBatches(pairs, BLOB_READ_BATCH_SIZE, (pair) => buildCandidateChange(reader, pair));
  return changes.sort(byPath);
};
