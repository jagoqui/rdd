import type { InternedLines } from '#assessment/domain/line-diff/line-diff.model.ts';

const BYTE_PRESERVING_ENCODING = 'windows-1252';

export const internLines = (
  oldLines: ReadonlyArray<Uint8Array>,
  newLines: ReadonlyArray<Uint8Array>,
): InternedLines => {
  const decoder = new TextDecoder(BYTE_PRESERVING_ENCODING);
  const ids = new Map<string, number>();
  const intern = (lines: ReadonlyArray<Uint8Array>): Int32Array =>
    Int32Array.from(lines, (line) => {
      const key = decoder.decode(line);
      const known = ids.get(key);
      if (known !== undefined) {
        return known;
      }
      ids.set(key, ids.size);
      return ids.size - 1;
    });
  return { old: intern(oldLines), new: intern(newLines) };
};
