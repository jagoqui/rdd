import { DELETE_BYTE, FIRST_QUOTED_CONTROL_BYTE, QUOTE_ESCAPES } from '#review-capture/domain/patch/patch.constants.ts';

const encoder = new TextEncoder();
const escapes = new Map(QUOTE_ESCAPES);

const isQuoted = (byte: number): boolean =>
  byte < FIRST_QUOTED_CONTROL_BYTE || byte >= DELETE_BYTE || escapes.has(byte);

const quoteByte = (byte: number): string => {
  const named = escapes.get(byte);
  if (named !== undefined) {
    return named;
  }
  return isQuoted(byte) ? `\\${byte.toString(8).padStart(3, '0')}` : String.fromCharCode(byte);
};

export const quotePath = (path: string): string => {
  const bytes = encoder.encode(path);
  return bytes.some(isQuoted) ? `"${Array.from(bytes, (byte) => quoteByte(byte)).join('')}"` : path;
};
