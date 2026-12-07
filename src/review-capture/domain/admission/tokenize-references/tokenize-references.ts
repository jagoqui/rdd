import type { ReferenceToken } from '#review-capture/domain/admission/admission.model.ts';

const QUOTES = ['"', "'", '`'];
const WHITESPACE = /\s/;

export const tokenizeReferences = (value: string): ReadonlyArray<ReferenceToken> => {
  const tokens: Array<ReferenceToken> = [];
  let start = -1;
  const flush = (end: number): void => {
    if (start >= 0 && start < end) {
      tokens.push({ value: value.slice(start, end), quoted: false });
    }
    start = -1;
  };
  let index = 0;
  while (index < value.length) {
    const char = value.charAt(index);
    const closing = QUOTES.includes(char) ? value.indexOf(char, index + 1) : -1;
    if (QUOTES.includes(char)) {
      flush(index);
      if (closing > index + 1) {
        tokens.push({ value: value.slice(index + 1, closing), quoted: true });
      }
      index = closing < 0 ? index + 1 : closing + 1;
    } else {
      if (WHITESPACE.test(char)) {
        flush(index);
      } else if (start < 0) {
        start = index;
      }
      index += 1;
    }
  }
  flush(value.length);
  return tokens;
};
