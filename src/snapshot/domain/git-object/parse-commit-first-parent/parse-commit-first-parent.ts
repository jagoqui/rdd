import type { StoredObject } from '#snapshot/domain/git-object/git-object.model.ts';

const PARENT_LINE = /^parent ([0-9a-f]{40})$/m;
const HEADER_END = '\n\n';
const decoder = new TextDecoder();

// Only the header is searched: a message line that reads `parent <oid>` is not a parent.
export const parseCommitFirstParent = (object: StoredObject): string | undefined => {
  if (object.type !== 'commit') {
    return undefined;
  }
  const [header = ''] = decoder.decode(object.content).split(HEADER_END, 1);
  return PARENT_LINE.exec(header)?.[1];
};
