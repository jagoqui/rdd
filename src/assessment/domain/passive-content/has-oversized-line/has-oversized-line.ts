import { MAX_MDX_LINE_BYTES } from '#assessment/domain/passive-content/passive-content.constants.ts';

const LINE_FEED = 0x0a;

export const hasOversizedLine = (content: Uint8Array): boolean => {
  let lineStart = 0;
  while (lineStart <= content.length) {
    const found = content.indexOf(LINE_FEED, lineStart);
    const lineEnd = found < 0 ? content.length : found;
    if (lineEnd - lineStart > MAX_MDX_LINE_BYTES) {
      return true;
    }
    lineStart = lineEnd + 1;
  }
  return false;
};
