import { trimWhitespace } from '#assessment/domain/passive-content/trim-whitespace/trim-whitespace.ts';

const OPENING = '/*';
const CLOSING = '*/';

export const trimLeadingBlockComments = (value: string): string => {
  let rest = value;
  while (rest.startsWith(OPENING)) {
    const end = rest.indexOf(CLOSING, OPENING.length);
    if (end < 0) {
      break;
    }
    rest = trimWhitespace(rest.slice(end + CLOSING.length));
  }
  return rest;
};
