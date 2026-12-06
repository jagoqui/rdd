import { escapedBacktick } from '#assessment/domain/passive-content/escaped-backtick/escaped-backtick.ts';
import { exactBacktickRunIndex } from '#assessment/domain/passive-content/exact-backtick-run-index/exact-backtick-run-index.ts';
import { trimWhitespace } from '#assessment/domain/passive-content/trim-whitespace/trim-whitespace.ts';

const BACKTICK = '`';

const backtickRunLength = (value: string, start: number): number => {
  let length = 1;
  while (value[start + length] === BACKTICK) {
    length += 1;
  }
  return length;
};

export const stripMarkdownCodeSpans = (value: string): string => {
  let visible = '';
  let rest = value;
  while (rest.length > 0) {
    const start = rest.indexOf(BACKTICK);
    if (start < 0) {
      visible += rest;
      break;
    }
    if (escapedBacktick(rest, start)) {
      visible += rest.slice(0, start + 1);
      rest = rest.slice(start + 1);
      continue;
    }
    visible += rest.slice(0, start);
    const run = backtickRunLength(rest, start);
    const remainder = rest.slice(start + run);
    const end = exactBacktickRunIndex(remainder, rest.slice(start, start + run));
    if (end < 0) {
      visible += rest.slice(start);
      break;
    }
    rest = remainder.slice(end + run);
  }
  return trimWhitespace(visible);
};
