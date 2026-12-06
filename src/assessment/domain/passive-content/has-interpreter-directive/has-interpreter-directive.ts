import {
  BYTE_ORDER_MARK,
  INTERPRETER_DIRECTIVE,
} from '#assessment/domain/passive-content/passive-content.constants.ts';
import { startsWithBytes } from '#assessment/domain/passive-content/starts-with-bytes/starts-with-bytes.ts';

export const hasInterpreterDirective = (content: Uint8Array): boolean => {
  const body = startsWithBytes(content, BYTE_ORDER_MARK) ? content.subarray(BYTE_ORDER_MARK.length) : content;
  return startsWithBytes(body, INTERPRETER_DIRECTIVE);
};
