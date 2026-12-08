import type { BuiltTree, CandidateEntry } from '#snapshot/domain/candidate-tree/candidate-tree.model.ts';
import { encodeTree } from '#snapshot/domain/git-object/encode-tree/encode-tree.ts';
import { MODE_TREE } from '#snapshot/domain/git-object/git-object.constants.ts';
import type { TreeEntry } from '#snapshot/domain/git-object/git-object.model.ts';
import { hashObject } from '#snapshot/domain/git-object/hash-object/hash-object.ts';

interface DirectoryNode {
  readonly files: Array<TreeEntry>;
  readonly directories: Map<string, DirectoryNode>;
}

const emptyNode = (): DirectoryNode => ({ files: [], directories: new Map() });

const childNode = (node: DirectoryNode, name: string): DirectoryNode => {
  const existing = node.directories.get(name);
  if (existing !== undefined) {
    return existing;
  }
  const child = emptyNode();
  node.directories.set(name, child);
  return child;
};

const insert = (root: DirectoryNode, entry: CandidateEntry): void => {
  const directories = entry.path.split('/').slice(0, -1);
  const name = entry.path.slice(entry.path.lastIndexOf('/') + 1);
  directories.reduce(childNode, root).files.push({ name, mode: entry.mode, oid: entry.oid });
};

const hashNode = (node: DirectoryNode, trees: Map<string, Uint8Array>): string => {
  const subtrees = [...node.directories].map(([name, child]) => ({
    name,
    mode: MODE_TREE,
    oid: hashNode(child, trees),
  }));
  const content = encodeTree([...node.files, ...subtrees]);
  const oid = hashObject('tree', content);
  trees.set(oid, content);
  return oid;
};

// Equivalent of `git write-tree` over the in-memory candidate index.
export const buildTree = (entries: ReadonlyArray<CandidateEntry>): BuiltTree => {
  const root = emptyNode();
  for (const entry of entries) {
    insert(root, entry);
  }
  const trees = new Map<string, Uint8Array>();
  return { oid: hashNode(root, trees), trees };
};
