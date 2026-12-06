import type { TreeDiff, TreeDiffSource } from '#snapshot/application/diff-trees/tree-diff.model.ts';
import { compareTreeEntries } from '#snapshot/domain/candidate-tree/compare-tree-entries/compare-tree-entries.ts';
import { decodeTree } from '#snapshot/domain/git-object/decode-tree/decode-tree.ts';
import type { TreeEntry } from '#snapshot/domain/git-object/git-object.model.ts';

const readEntries = async (source: TreeDiffSource, oid: string | undefined): Promise<Array<TreeEntry>> => {
  if (oid === undefined) {
    return [];
  }
  const built = source.built.get(oid);
  return built === undefined ? source.objects.readTree(oid) : decodeTree(built);
};

export const diffTrees = async (
  source: TreeDiffSource,
  baseOid: string | undefined,
  candidateOid: string | undefined,
  prefix: string,
  diff: TreeDiff,
): Promise<void> => {
  if (baseOid === candidateOid) {
    return;
  }
  if (candidateOid !== undefined) {
    diff.treesToWrite.add(candidateOid);
  }
  const [base, candidate] = await Promise.all([readEntries(source, baseOid), readEntries(source, candidateOid)]);
  const comparison = compareTreeEntries(base, candidate, prefix);
  diff.changed.push(...comparison.changedLeaves);
  await Promise.all(
    comparison.nestedPairs.map((pair) => diffTrees(source, pair.baseOid, pair.candidateOid, pair.prefix, diff)),
  );
};
