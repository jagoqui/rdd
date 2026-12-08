import type { DiffStat } from '#assessment/domain/diff-stat/diff-stat.model.ts';

export const isInspectableChange = ({ additions, deletions, binary, modeOnly, generated }: DiffStat): boolean =>
  additions + deletions !== 0 && !binary && !modeOnly && !generated;
