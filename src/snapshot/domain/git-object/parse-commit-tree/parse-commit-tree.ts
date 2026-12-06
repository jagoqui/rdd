import type { StoredObject } from '#snapshot/domain/git-object/git-object.model.ts';

const TREE_LINE = /^tree ([0-9a-f]{40})$/m;
const decoder = new TextDecoder();

export const parseCommitTree = (object: StoredObject): string | undefined =>
  object.type === 'commit' ? TREE_LINE.exec(decoder.decode(object.content))?.[1] : undefined;
