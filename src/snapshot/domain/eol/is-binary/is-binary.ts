import type { TextStats } from '#snapshot/domain/eol/eol.model.ts';

// git convert.c convert_is_binary.
export const isBinary = (stats: TextStats): boolean =>
  stats.lonecr > 0 || stats.nul > 0 || stats.printable >> 7 < stats.nonprintable;
