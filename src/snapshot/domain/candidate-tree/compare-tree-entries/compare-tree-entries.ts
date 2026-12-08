import type { NestedTreePair, TreeComparison } from '#snapshot/domain/candidate-tree/candidate-tree.model.ts';
import { MODE_TREE } from '#snapshot/domain/git-object/git-object.constants.ts';
import type { TreeEntry } from '#snapshot/domain/git-object/git-object.model.ts';

interface EntryPair {
  readonly base?: TreeEntry;
  readonly candidate?: TreeEntry;
}

const isUnchanged = (pair: EntryPair): boolean =>
  pair.base !== undefined &&
  pair.candidate !== undefined &&
  pair.base.oid === pair.candidate.oid &&
  pair.base.mode === pair.candidate.mode;

const treeOid = (entry: TreeEntry | undefined): string | undefined =>
  entry?.mode === MODE_TREE ? entry.oid : undefined;

const isLeaf = (entry: TreeEntry | undefined): boolean => entry !== undefined && entry.mode !== MODE_TREE;

// `git diff-tree -r --no-renames --ignore-submodules=none` path semantics: a leaf counts once, even
// when it replaces another leaf, and trees on either side are descended into.
export const compareTreeEntries = (
  base: ReadonlyArray<TreeEntry>,
  candidate: ReadonlyArray<TreeEntry>,
  prefix: string,
): TreeComparison => {
  const pairs = new Map<string, EntryPair>(base.map((entry) => [entry.name, { base: entry }]));
  for (const entry of candidate) {
    pairs.set(entry.name, { ...pairs.get(entry.name), candidate: entry });
  }
  const changedLeaves: Array<string> = [];
  const nestedPairs: Array<NestedTreePair> = [];
  for (const [name, pair] of pairs) {
    const path = prefix + name;
    if (isUnchanged(pair)) {
      continue;
    }
    if (isLeaf(pair.base) || isLeaf(pair.candidate)) {
      changedLeaves.push(path);
    }
    const baseOid = treeOid(pair.base);
    const candidateOid = treeOid(pair.candidate);
    if (baseOid !== undefined || candidateOid !== undefined) {
      nestedPairs.push({ baseOid, candidateOid, prefix: `${path}/` });
    }
  }
  return { changedLeaves, nestedPairs };
};
