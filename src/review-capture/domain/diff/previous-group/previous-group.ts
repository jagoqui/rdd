import type { ChangeGroup, ChangeSide } from '#review-capture/domain/diff/diff.model.ts';

export const previousGroup = (side: ChangeSide, group: ChangeGroup): boolean => {
  if (group.start === 0) {
    return false;
  }
  group.end = group.start - 1;
  group.start = group.end;
  while (side.changed[group.start - 1] === 1) {
    group.start -= 1;
  }
  return true;
};
