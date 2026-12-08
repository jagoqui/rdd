import type { IndexEntry, IndexEntryGroup } from '#snapshot/domain/git-index/git-index.model.ts';

export const groupByPath = (entries: ReadonlyArray<IndexEntry>): Array<IndexEntryGroup> => {
  const groups: Array<IndexEntryGroup> = [];
  for (const entry of entries) {
    const last = groups.at(-1);
    if (last !== undefined && last[0].path === entry.path) {
      last.push(entry);
    } else {
      groups.push([entry]);
    }
  }
  return groups;
};
