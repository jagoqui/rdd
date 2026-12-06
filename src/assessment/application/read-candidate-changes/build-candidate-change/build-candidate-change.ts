import type { TreeObjectEntry, TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import type {
  CandidateChange,
  ChangedEntryPair,
} from '#assessment/application/read-candidate-changes/candidate-change.model.ts';
import { MODE_GITLINK } from '#assessment/application/read-candidate-changes/read-candidate-changes.constants.ts';
import type { DiffStat } from '#assessment/domain/diff-stat/diff-stat.model.ts';
import { diffLines } from '#assessment/domain/line-diff/diff-lines/diff-lines.ts';
import { isGeneratedGoldenPath } from '#assessment/domain/line-diff/is-generated-golden-path/is-generated-golden-path.ts';

const readSide = async (
  reader: TreeObjectReader,
  entry: TreeObjectEntry | undefined,
): Promise<Uint8Array | undefined> => {
  if (entry === undefined) {
    return undefined;
  }
  return entry.mode === MODE_GITLINK
    ? new TextEncoder().encode(`Subproject commit ${entry.oid}\n`)
    : reader.readBlob(entry.oid);
};

const statFor = (
  pair: ChangedEntryPair,
  oldBytes: Uint8Array | undefined,
  newBytes: Uint8Array | undefined,
): DiffStat => {
  const { path, oldEntry, newEntry } = pair;
  const modeOnly = oldEntry !== undefined && newEntry !== undefined && oldEntry.oid === newEntry.oid;
  const generated = isGeneratedGoldenPath(path);
  const diff = modeOnly ? { added: [], deleted: 0, binary: false } : diffLines(oldBytes, newBytes);
  const countsLines = !diff.binary && !generated && !modeOnly;
  return {
    path,
    additions: countsLines ? diff.added.length : 0,
    deletions: countsLines ? diff.deleted : 0,
    binary: diff.binary,
    generated,
    modeOnly,
    oldMode: oldEntry?.mode,
    newMode: newEntry?.mode,
  };
};

export const buildCandidateChange = async (
  reader: TreeObjectReader,
  pair: ChangedEntryPair,
): Promise<CandidateChange> => {
  const { oldEntry, newEntry } = pair;
  const oldBytes = await readSide(reader, oldEntry);
  const newBytes = oldEntry?.oid === newEntry?.oid ? oldBytes : await readSide(reader, newEntry);
  return {
    stat: statFor(pair, oldBytes, newBytes),
    oldSize: oldBytes?.length ?? 0,
    newSize: newBytes?.length ?? 0,
    readOld: () => readSide(reader, oldEntry),
    readNew: () => readSide(reader, newEntry),
  };
};
