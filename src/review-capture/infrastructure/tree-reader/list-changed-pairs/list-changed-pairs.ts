import type { EntryPair, TreeEntry } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import {
  GITLINK_MODE,
  MODE_RADIX,
  TREE_MODE,
} from '#review-capture/infrastructure/tree-reader/tree-reader.constants.ts';
import type { GitObjectSource, TreeObjectEntry } from '#review-capture/infrastructure/tree-reader/tree-reader.model.ts';

const isTree = (entry: TreeObjectEntry | undefined): entry is TreeObjectEntry => entry?.mode === TREE_MODE;

const toTreeEntry = (path: string, { mode, oid }: TreeObjectEntry): TreeEntry => ({
  path,
  mode: mode.toString(MODE_RADIX),
  kind: mode === GITLINK_MODE ? 'commit' : 'blob',
  id: oid,
});

const leafEntry = (path: string, entry: TreeObjectEntry | undefined): ReadonlyArray<TreeEntry> =>
  entry === undefined || isTree(entry) ? [] : [toTreeEntry(path, entry)];

const isSameLeaf = (before: TreeObjectEntry | undefined, after: TreeObjectEntry | undefined): boolean =>
  before?.oid === after?.oid && before?.mode === after?.mode;

const readEntries = async (
  source: GitObjectSource,
  oid: string | undefined,
): Promise<ReadonlyMap<string, TreeObjectEntry>> =>
  new Map((oid === undefined ? [] : await source.readTree(oid)).map((entry) => [entry.name, entry]));

const pairsOf = async (
  source: GitObjectSource,
  path: string,
  before: TreeObjectEntry | undefined,
  after: TreeObjectEntry | undefined,
): Promise<ReadonlyArray<EntryPair>> => {
  const nested = await listChangedPairs(
    source,
    isTree(before) ? before.oid : undefined,
    isTree(after) ? after.oid : undefined,
    `${path}/`,
  );
  if (isSameLeaf(before, after)) {
    return nested;
  }
  const [oldEntry] = leafEntry(path, before);
  const [newEntry] = leafEntry(path, after);
  return oldEntry === undefined && newEntry === undefined
    ? nested
    : [
        {
          path,
          ...(oldEntry === undefined ? {} : { before: oldEntry }),
          ...(newEntry === undefined ? {} : { after: newEntry }),
        },
        ...nested,
      ];
};

export const listChangedPairs = async (
  source: GitObjectSource,
  baseOid: string | undefined,
  candidateOid: string | undefined,
  prefix: string,
): Promise<ReadonlyArray<EntryPair>> => {
  if (baseOid === candidateOid) {
    return [];
  }
  const [before, after] = await Promise.all([readEntries(source, baseOid), readEntries(source, candidateOid)]);
  const names = new Set([...before.keys(), ...after.keys()]);
  const groups = await Promise.all(
    [...names].map((name) => pairsOf(source, `${prefix}${name}`, before.get(name), after.get(name))),
  );
  return groups.flat();
};
