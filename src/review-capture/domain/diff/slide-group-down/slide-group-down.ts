import type { ChangeGroup, ChangeSide } from '#review-capture/domain/diff/diff.model.ts';

export const slideGroupDown = (side: ChangeSide, group: ChangeGroup): boolean => {
  if (group.end >= side.ids.length || side.ids[group.start] !== side.ids[group.end]) {
    return false;
  }
  side.changed[group.start] = 0;
  group.start += 1;
  side.changed[group.end] = 1;
  group.end += 1;
  while (side.changed[group.end] === 1) {
    group.end += 1;
  }
  return true;
};
