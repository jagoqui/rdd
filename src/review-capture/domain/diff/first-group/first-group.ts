import type { ChangeGroup, ChangeSide } from '#review-capture/domain/diff/diff.model.ts';

export const firstGroup = (side: ChangeSide): ChangeGroup => {
  let end = 0;
  while (side.changed[end] === 1) {
    end += 1;
  }
  return { start: 0, end };
};
