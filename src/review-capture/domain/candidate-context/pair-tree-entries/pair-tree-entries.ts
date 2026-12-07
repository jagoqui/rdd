import type { EntryPair, TreeEntry } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import { comparePaths } from '#review-capture/domain/candidate-context/compare-paths/compare-paths.ts';

type EntryMap = ReadonlyMap<string, TreeEntry>;

const isUnchanged = (before: TreeEntry | undefined, after: TreeEntry | undefined): boolean =>
  before !== undefined && after !== undefined && before.id === after.id && before.mode === after.mode;

const pairOf = (path: string, before: TreeEntry | undefined, after: TreeEntry | undefined): EntryPair => ({
  path,
  ...(before === undefined ? {} : { before }),
  ...(after === undefined ? {} : { after }),
});

export const pairTreeEntries = (before: EntryMap, after: EntryMap): ReadonlyArray<EntryPair> =>
  [...new Set([...before.keys(), ...after.keys()])]
    .sort(comparePaths)
    .filter((path) => !isUnchanged(before.get(path), after.get(path)))
    .map((path) => pairOf(path, before.get(path), after.get(path)));
