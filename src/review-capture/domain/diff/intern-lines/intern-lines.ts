import type { InternedLines } from '#review-capture/domain/diff/diff.model.ts';

export const internLines = (oldLines: ReadonlyArray<string>, newLines: ReadonlyArray<string>): InternedLines => {
  const table = new Map<string, number>();
  const idOf = (line: string): number => {
    const known = table.get(line);
    if (known !== undefined) {
      return known;
    }
    table.set(line, table.size);
    return table.size - 1;
  };
  return {
    oldIds: Int32Array.from(oldLines, (line) => idOf(line)),
    newIds: Int32Array.from(newLines, (line) => idOf(line)),
  };
};
