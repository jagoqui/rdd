// Own reader for the git index, versions 2, 3 and 4 (PRD Q08). RDD never
// writes the real index (I1); it only reads it.
// Format: https://git-scm.com/docs/index-format
import { RepositoryFeatureUnsupportedError } from './errors.ts';

export interface IndexEntry {
  path: string;
  oid: string;
  /** Git object mode: 0o100644, 0o100755, 0o120000 or 0o160000. */
  mode: number;
  stage: number;
  assumeValid: boolean;
  skipWorktree: boolean;
  intentToAdd: boolean;
  size: number;
  ino: number;
  uid: number;
  gid: number;
  dev: number;
  mtimeSec: number;
  mtimeNsec: number;
  ctimeSec: number;
  ctimeNsec: number;
}

export interface GitIndex {
  version: 2 | 3 | 4;
  entries: IndexEntry[];
  /** Optional extensions (uppercase signature) that were skipped. */
  ignoredExtensions: string[];
}

const SIGNATURE = 0x44495243; // "DIRC"
const OID_BYTES = 20;
const ENTRY_FIXED_BYTES = 62; // 10 x u32 stat fields + oid + u16 flags
const FLAG_ASSUME_VALID = 0x8000;
const FLAG_EXTENDED = 0x4000;
const FLAG_STAGE_MASK = 0x3000;
const EXT_SKIP_WORKTREE = 0x4000;
const EXT_INTENT_TO_ADD = 0x2000;

const MANDATORY_EXTENSIONS: Record<string, 'split-index' | 'sparse-index'> = {
  link: 'split-index',
  sdir: 'sparse-index',
};

const utf8 = new TextDecoder('utf-8', { fatal: true });

function decodePath(bytes: Uint8Array): string {
  try {
    return utf8.decode(bytes);
  } catch {
    throw new RepositoryFeatureUnsupportedError('non-utf8-path', { detail: Buffer.from(bytes).toString('hex') });
  }
}

function truncated(): Error {
  return new Error('git index is truncated or corrupt');
}

export function readIndex(data: Uint8Array): GitIndex {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (data.byteLength < 12 + OID_BYTES || view.getUint32(0) !== SIGNATURE) {
    throw new Error('not a git index (missing DIRC signature)');
  }
  const version = view.getUint32(4);
  if (version !== 2 && version !== 3 && version !== 4) {
    throw new RepositoryFeatureUnsupportedError('index-version', { detail: String(version) });
  }
  const count = view.getUint32(8);
  const end = data.byteLength - OID_BYTES; // trailing checksum
  const entries: IndexEntry[] = [];
  let offset = 12;
  let previousPath: Uint8Array = new Uint8Array(0);

  for (let i = 0; i < count; i += 1) {
    if (offset + ENTRY_FIXED_BYTES > end) {
      throw truncated();
    }
    const entryStart = offset;
    const u32 = (index: number): number => view.getUint32(entryStart + index * 4);
    const oid = Buffer.from(data.subarray(entryStart + 40, entryStart + 40 + OID_BYTES)).toString('hex');
    const flags = view.getUint16(entryStart + 60);
    offset = entryStart + ENTRY_FIXED_BYTES;
    let extendedFlags = 0;
    if (flags & FLAG_EXTENDED) {
      if (version < 3) {
        throw new Error('extended index entry flag in an index v2');
      }
      extendedFlags = view.getUint16(offset);
      offset += 2;
    }

    let pathBytes: Uint8Array;
    if (version === 4) {
      // Prefix compression: varint N = bytes to drop from the previous path,
      // then a NUL-terminated suffix. No padding.
      let byte = data[offset++]!;
      let strip = byte & 0x7f;
      while (byte & 0x80) {
        byte = data[offset++]!;
        strip = ((strip + 1) << 7) | (byte & 0x7f);
      }
      if (strip > previousPath.byteLength) {
        throw truncated();
      }
      const nul = data.indexOf(0, offset);
      if (nul < 0 || nul >= end) {
        throw truncated();
      }
      const suffix = data.subarray(offset, nul);
      const keep = previousPath.byteLength - strip;
      pathBytes = new Uint8Array(keep + suffix.byteLength);
      pathBytes.set(previousPath.subarray(0, keep), 0);
      pathBytes.set(suffix, keep);
      offset = nul + 1;
    } else {
      const nul = data.indexOf(0, offset);
      if (nul < 0 || nul >= end) {
        throw truncated();
      }
      pathBytes = data.subarray(offset, nul);
      // Entries are NUL-padded to a multiple of 8 bytes (1 to 8 NULs).
      const length = nul - entryStart;
      offset = entryStart + ((length + 8) & ~7);
    }
    previousPath = pathBytes;

    entries.push({
      path: decodePath(pathBytes),
      oid,
      mode: u32(6),
      stage: (flags & FLAG_STAGE_MASK) >> 12,
      assumeValid: (flags & FLAG_ASSUME_VALID) !== 0,
      skipWorktree: (extendedFlags & EXT_SKIP_WORKTREE) !== 0,
      intentToAdd: (extendedFlags & EXT_INTENT_TO_ADD) !== 0,
      ctimeSec: u32(0),
      ctimeNsec: u32(1),
      mtimeSec: u32(2),
      mtimeNsec: u32(3),
      dev: u32(4),
      ino: u32(5),
      uid: u32(7),
      gid: u32(8),
      size: u32(9),
    });
  }

  // Extensions: 4-byte signature, u32 size, payload. Uppercase first byte
  // means optional (safe to ignore); anything else is mandatory.
  const ignoredExtensions: string[] = [];
  while (offset + 8 <= end) {
    const signature = String.fromCharCode(...data.subarray(offset, offset + 4));
    const size = view.getUint32(offset + 4);
    const first = signature.charCodeAt(0);
    if (first >= 0x41 && first <= 0x5a) {
      ignoredExtensions.push(signature);
    } else {
      const feature = MANDATORY_EXTENSIONS[signature];
      throw new RepositoryFeatureUnsupportedError(feature ?? 'index-extension', { detail: signature });
    }
    offset += 8 + size;
  }
  if (offset !== end) {
    throw truncated();
  }
  return { version, entries, ignoredExtensions };
}
