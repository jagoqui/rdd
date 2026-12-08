import type { ChangeGroup, ChangeSide } from '#review-capture/domain/diff/diff.model.ts';

export const slideGroupUp = (side: ChangeSide, group: ChangeGroup): boolean => {
  if (group.start === 0 || side.ids[group.start - 1] !== side.ids[group.end - 1]) {
    return false;
  }
  group.start -= 1;
  side.changed[group.start] = 1;
  group.end -= 1;
  side.changed[group.end] = 0;
  while (side.changed[group.start - 1] === 1) {
    group.start -= 1;
  }
  return true;
};
