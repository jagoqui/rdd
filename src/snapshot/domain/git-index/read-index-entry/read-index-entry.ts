import { bytesToHex } from '#snapshot/domain/bytes/bytes-to-hex/bytes-to-hex.ts';
import { decodeIndexPath } from '#snapshot/domain/git-index/decode-index-path/decode-index-path.ts';
import {
  ENTRY_FIXED_BYTES,
  ENTRY_FLAGS_OFFSET,
  ENTRY_OID_OFFSET,
  EXTENDED_INTENT_TO_ADD,
  EXTENDED_SKIP_WORKTREE,
  FLAG_ASSUME_VALID,
  FLAG_EXTENDED,
  FLAG_STAGE_MASK,
  FLAG_STAGE_SHIFT,
} from '#snapshot/domain/git-index/git-index.constants.ts';
import type { IndexCursor, IndexEntryRead } from '#snapshot/domain/git-index/git-index.model.ts';
import { indexTruncatedError } from '#snapshot/domain/git-index/index-truncated-error/index-truncated-error.ts';
import { readEntryPath } from '#snapshot/domain/git-index/read-entry-path/read-entry-path.ts';
import { OID_BYTES } from '#snapshot/domain/git-object/git-object.constants.ts';

const readExtendedFlags = (cursor: IndexCursor, flags: number, offset: number): number => {
  if ((flags & FLAG_EXTENDED) === 0) {
    return 0;
  }
  if (cursor.version < 3) {
    throw new Error('extended index entry flag in an index v2');
  }
  return cursor.view.getUint16(offset);
};

export const readIndexEntry = (cursor: IndexCursor, start: number, previousPath: Uint8Array): IndexEntryRead => {
  if (start + ENTRY_FIXED_BYTES > cursor.end) {
    throw indexTruncatedError();
  }
  const u32 = (field: number): number => cursor.view.getUint32(start + field * 4);
  const oidStart = start + ENTRY_OID_OFFSET;
  const oid = bytesToHex(cursor.data.subarray(oidStart, oidStart + OID_BYTES));
  const flags = cursor.view.getUint16(start + ENTRY_FLAGS_OFFSET);
  const extendedFlags = readExtendedFlags(cursor, flags, start + ENTRY_FIXED_BYTES);
  const pathStart = start + ENTRY_FIXED_BYTES + ((flags & FLAG_EXTENDED) === 0 ? 0 : 2);
  const path = readEntryPath(cursor, start, pathStart, previousPath);
  return {
    path,
    entry: {
      path: decodeIndexPath(path.bytes),
      oid,
      mode: u32(6),
      stage: (flags & FLAG_STAGE_MASK) >> FLAG_STAGE_SHIFT,
      assumeValid: (flags & FLAG_ASSUME_VALID) !== 0,
      skipWorktree: (extendedFlags & EXTENDED_SKIP_WORKTREE) !== 0,
      intentToAdd: (extendedFlags & EXTENDED_INTENT_TO_ADD) !== 0,
      ctimeSec: u32(0),
      ctimeNsec: u32(1),
      mtimeSec: u32(2),
      mtimeNsec: u32(3),
      dev: u32(4),
      ino: u32(5),
      uid: u32(7),
      gid: u32(8),
      size: u32(9),
    },
  };
};
