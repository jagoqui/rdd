import { NEWLINE_BYTE } from '#assessment/domain/line-diff/line-diff.constants.ts';

export const splitLines = (content: Uint8Array): Array<Uint8Array> => {
  const lines: Array<Uint8Array> = [];
  let start = 0;
  while (start < content.length) {
    const newline = content.indexOf(NEWLINE_BYTE, start);
    const end = newline === -1 ? content.length : newline + 1;
    lines.push(content.subarray(start, end));
    start = end;
  }
  return lines;
};
