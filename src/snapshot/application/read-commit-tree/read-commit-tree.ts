import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import { parseCommitTree } from '#snapshot/domain/git-object/parse-commit-tree/parse-commit-tree.ts';

export const readCommitTree = async (objects: Pick<ObjectDatabase, 'read'>, commit: string): Promise<string> => {
  const tree = parseCommitTree(await objects.read(commit));
  if (tree === undefined) {
    throw new Error(`object ${commit} is not a commit`);
  }
  return tree;
};
