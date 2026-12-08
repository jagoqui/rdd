import type { TreeObjectEntry, TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import type { ChangedEntryPair } from '#assessment/application/read-candidate-changes/candidate-change.model.ts';
import { MODE_TREE } from '#assessment/application/read-candidate-changes/read-candidate-changes.constants.ts';

const isTree = (entry: TreeObjectEntry | undefined): entry is TreeObjectEntry => entry?.mode === MODE_TREE;

const leafOf = (entry: TreeObjectEntry | undefined): TreeObjectEntry | undefined =>
  entry === undefined || isTree(entry) ? undefined : entry;

const isSameLeaf = (base: TreeObjectEntry | undefined, candidate: TreeObjectEntry | undefined): boolean =>
  base?.oid === candidate?.oid && base?.mode === candidate?.mode;

const readEntries = async (
  reader: TreeObjectReader,
  oid: string | undefined,
): Promise<ReadonlyMap<string, TreeObjectEntry>> => {
  const entries = oid === undefined ? [] : await reader.readTree(oid);
  return new Map(entries.map((entry) => [entry.name, entry]));
};

const pairsFor = async (
  reader: TreeObjectReader,
  path: string,
  base: TreeObjectEntry | undefined,
  candidate: TreeObjectEntry | undefined,
): Promise<Array<ChangedEntryPair>> => {
  const nested = await listChangedEntries(
    reader,
    isTree(base) ? base.oid : undefined,
    isTree(candidate) ? candidate.oid : undefined,
    `${path}/`,
  );
  const oldEntry = leafOf(base);
  const newEntry = leafOf(candidate);
  const leaf = isSameLeaf(oldEntry, newEntry) ? [] : [{ path, oldEntry, newEntry }];
  return [...leaf, ...nested];
};

export const listChangedEntries = async (
  reader: TreeObjectReader,
  baseOid: string | undefined,
  candidateOid: string | undefined,
  prefix: string,
): Promise<Array<ChangedEntryPair>> => {
  if (baseOid === candidateOid) {
    return [];
  }
  const [base, candidate] = await Promise.all([readEntries(reader, baseOid), readEntries(reader, candidateOid)]);
  const names = new Set([...base.keys(), ...candidate.keys()]);
  const groups = await Promise.all(
    [...names].map((name) => pairsFor(reader, `${prefix}${name}`, base.get(name), candidate.get(name))),
  );
  return groups.flat();
};
