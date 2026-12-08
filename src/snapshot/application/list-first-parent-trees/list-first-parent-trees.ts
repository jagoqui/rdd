import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import { parseCommitFirstParent } from '#snapshot/domain/git-object/parse-commit-first-parent/parse-commit-first-parent.ts';
import { parseCommitTree } from '#snapshot/domain/git-object/parse-commit-tree/parse-commit-tree.ts';

// `git log --first-parent -n <limit> <head>~1` as trees: the ancestors of the head, newest first.
export const listFirstParentTrees = async (
  objects: Pick<ObjectDatabase, 'read'>,
  headCommit: string,
  limit: number,
): Promise<Array<string>> => {
  const trees: Array<string> = [];
  let commit = parseCommitFirstParent(await objects.read(headCommit));
  while (commit !== undefined && trees.length < limit) {
    const object = await objects.read(commit);
    const tree = parseCommitTree(object);
    if (tree === undefined) {
      throw new Error(`object ${commit} is not a commit`);
    }
    trees.push(tree);
    commit = parseCommitFirstParent(object);
  }
  return trees;
};
