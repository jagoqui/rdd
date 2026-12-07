import type { ChangeGroup, ChangeSide } from '#review-capture/domain/diff/diff.model.ts';
import { firstGroup } from '#review-capture/domain/diff/first-group/first-group.ts';
import { nextGroup } from '#review-capture/domain/diff/next-group/next-group.ts';
import { previousGroup } from '#review-capture/domain/diff/previous-group/previous-group.ts';
import { slideGroupDown } from '#review-capture/domain/diff/slide-group-down/slide-group-down.ts';
import { slideGroupUp } from '#review-capture/domain/diff/slide-group-up/slide-group-up.ts';

const isFilled = (group: ChangeGroup): boolean => group.end > group.start;

const settleGroup = (side: ChangeSide, group: ChangeGroup, other: ChangeSide, otherGroup: ChangeGroup): void => {
  let groupSize = 0;
  let earliestEnd = 0;
  let endMatchingOther = -1;
  do {
    groupSize = group.end - group.start;
    endMatchingOther = -1;
    while (slideGroupUp(side, group)) {
      previousGroup(other, otherGroup);
    }
    earliestEnd = group.end;
    if (isFilled(otherGroup)) {
      endMatchingOther = group.end;
    }
    while (slideGroupDown(side, group)) {
      nextGroup(other, otherGroup);
      if (isFilled(otherGroup)) {
        endMatchingOther = group.end;
      }
    }
  } while (groupSize !== group.end - group.start);
  if (group.end !== earliestEnd && endMatchingOther !== -1) {
    while (!isFilled(otherGroup)) {
      slideGroupUp(side, group);
      previousGroup(other, otherGroup);
    }
  }
};

const compactSide = (side: ChangeSide, other: ChangeSide): void => {
  const group = firstGroup(side);
  const otherGroup = firstGroup(other);
  let more = true;
  while (more) {
    if (isFilled(group)) {
      settleGroup(side, group, other, otherGroup);
    }
    more = nextGroup(side, group);
    if (more) {
      nextGroup(other, otherGroup);
    }
  }
};

export const compactChanges = (oldSide: ChangeSide, newSide: ChangeSide): void => {
  compactSide(oldSide, newSide);
  compactSide(newSide, oldSide);
};
