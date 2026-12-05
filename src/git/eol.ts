// Check-in end-of-line conversion, transcribed from git's convert.c
// (convert_attrs, gather_stats, convert_is_binary, crlf_to_git).
import type { AttributeState, Attributes } from './attributes.ts';

export type AutoCrlf = 'true' | 'false' | 'input';
export type CrlfAction = 'binary' | 'text' | 'auto';

interface TextStats {
  nul: number;
  lonecr: number;
  lonelf: number;
  crlf: number;
  printable: number;
  nonprintable: number;
}

function checkCrlf(state: AttributeState | undefined): CrlfAction | undefined {
  if (state === true) return 'text';
  if (state === false) return 'binary';
  if (state === 'input') return 'text';
  if (state === 'auto') return 'auto';
  return undefined;
}

export function crlfAction(attributes: Attributes, autocrlf: AutoCrlf): CrlfAction {
  let action = checkCrlf(attributes.get('text')) ?? checkCrlf(attributes.get('crlf'));
  const eol = attributes.get('eol');
  if (action === undefined && (eol === 'lf' || eol === 'crlf')) {
    action = 'text';
  }
  if (action !== undefined) {
    return action;
  }
  return autocrlf === 'false' ? 'binary' : 'auto';
}

export function gatherStats(data: Uint8Array): TextStats {
  const stats: TextStats = { nul: 0, lonecr: 0, lonelf: 0, crlf: 0, printable: 0, nonprintable: 0 };
  const size = data.byteLength;
  for (let i = 0; i < size; i += 1) {
    const c = data[i]!;
    if (c === 0x0d) {
      if (i + 1 < size && data[i + 1] === 0x0a) {
        stats.crlf += 1;
        i += 1;
      } else {
        stats.lonecr += 1;
      }
      continue;
    }
    if (c === 0x0a) {
      stats.lonelf += 1;
      continue;
    }
    if (c === 127) {
      stats.nonprintable += 1;
    } else if (c < 32) {
      if (c === 0x08 || c === 0x09 || c === 0x1b || c === 0x0c) {
        stats.printable += 1;
      } else {
        if (c === 0) {
          stats.nul += 1;
        }
        stats.nonprintable += 1;
      }
    } else {
      stats.printable += 1;
    }
  }
  if (size >= 1 && data[size - 1] === 0x1a) {
    stats.nonprintable -= 1;
  }
  return stats;
}

export function isBinary(stats: TextStats): boolean {
  return stats.lonecr > 0 || stats.nul > 0 || stats.printable >> 7 < stats.nonprintable;
}

/** git's has_crlf_in_index test, applied to the index blob of the same path. */
export function blobHasCrlf(blob: Uint8Array | undefined): boolean {
  if (blob === undefined || blob.indexOf(0x0d) < 0) {
    return false;
  }
  const stats = gatherStats(blob);
  return !isBinary(stats) && stats.crlf > 0;
}

/**
 * Returns the bytes git would store for `data`. `indexHasCrlf` is consulted
 * lazily, only for auto-detected text that contains CRLF.
 */
export async function convertToGit(data: Uint8Array, action: CrlfAction, indexHasCrlf: () => Promise<boolean>): Promise<Uint8Array> {
  if (action === 'binary' || data.byteLength === 0) {
    return data;
  }
  const stats = gatherStats(data);
  if (stats.crlf === 0) {
    return data;
  }
  if (action === 'auto') {
    if (isBinary(stats) || (await indexHasCrlf())) {
      return data;
    }
  }
  const out = new Uint8Array(data.byteLength - stats.crlf);
  let length = 0;
  for (let i = 0; i < data.byteLength; i += 1) {
    const c = data[i]!;
    if (action === 'auto') {
      // Lone CRs were already rejected as binary: drop every CR.
      if (c !== 0x0d) out[length++] = c;
    } else if (!(c === 0x0d && i + 1 < data.byteLength && data[i + 1] === 0x0a)) {
      out[length++] = c;
    }
  }
  return out.subarray(0, length);
}
