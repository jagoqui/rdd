import type { EntryPath, IndexCursor } from '#snapshot/domain/git-index/git-index.model.ts';
import { indexTruncatedError } from '#snapshot/domain/git-index/index-truncated-error/index-truncated-error.ts';

const VARINT_CONTINUE = 0x80;
const VARINT_VALUE = 0x7f;

const byteAt = (cursor: IndexCursor, offset: number): number => cursor.data[offset] ?? 0;

const findTerminator = (cursor: IndexCursor, offset: number): number => {
  const nul = cursor.data.indexOf(0, offset);
  if (nul < 0 || nul >= cursor.end) {
    throw indexTruncatedError();
  }
  return nul;
};

const readPrefixCompressedPath = (cursor: IndexCursor, start: number, previousPath: Uint8Array): EntryPath => {
  let offset = start;
  let byte = byteAt(cursor, offset);
  let strip = byte & VARINT_VALUE;
  while (byte & VARINT_CONTINUE) {
    offset += 1;
    byte = byteAt(cursor, offset);
    strip = ((strip + 1) << 7) | (byte & VARINT_VALUE);
  }
  offset += 1;
  if (strip > previousPath.byteLength) {
    throw indexTruncatedError();
  }
  const nul = findTerminator(cursor, offset);
  const suffix = cursor.data.subarray(offset, nul);
  const keep = previousPath.byteLength - strip;
  const bytes = new Uint8Array(keep + suffix.byteLength);
  bytes.set(previousPath.subarray(0, keep), 0);
  bytes.set(suffix, keep);
  return { bytes, next: nul + 1 };
};

const readPaddedPath = (cursor: IndexCursor, entryStart: number, pathStart: number): EntryPath => {
  const nul = findTerminator(cursor, pathStart);
  const length = nul - entryStart;
  return { bytes: cursor.data.subarray(pathStart, nul), next: entryStart + ((length + 8) & ~7) };
};

// git index-format: v4 prefix-compresses paths without padding; v2/v3 NUL-pad entries to 8 bytes.
export const readEntryPath = (
  cursor: IndexCursor,
  entryStart: number,
  pathStart: number,
  previousPath: Uint8Array,
): EntryPath =>
  cursor.version === 4
    ? readPrefixCompressedPath(cursor, pathStart, previousPath)
    : readPaddedPath(cursor, entryStart, pathStart);
