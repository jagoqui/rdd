import type { ChangeGroup, ChangeSide } from '#review-capture/domain/diff/diff.model.ts';

export const nextGroup = (side: ChangeSide, group: ChangeGroup): boolean => {
  if (group.end === side.ids.length) {
    return false;
  }
  group.start = group.end + 1;
  group.end = group.start;
  while (side.changed[group.end] === 1) {
    group.end += 1;
  }
  return true;
};
