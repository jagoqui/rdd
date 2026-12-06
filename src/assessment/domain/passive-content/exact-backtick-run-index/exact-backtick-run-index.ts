import { escapedBacktick } from '#assessment/domain/passive-content/escaped-backtick/escaped-backtick.ts';

const BACKTICK = '`';

export const exactBacktickRunIndex = (value: string, marker: string): number => {
  let offset = 0;
  while (offset < value.length) {
    const index = value.indexOf(marker, offset);
    if (index < 0) {
      return -1;
    }
    const touchesAnotherBacktick = value[index - 1] === BACKTICK || value[index + marker.length] === BACKTICK;
    if (!touchesAnotherBacktick && !escapedBacktick(value, index)) {
      return index;
    }
    offset = index + 1;
  }
  return -1;
};
