import type { DiffStat } from '#assessment/domain/diff-stat/diff-stat.model.ts';

export const isEmptyContentStat = (stat: DiffStat): boolean =>
  !stat.binary && !stat.modeOnly && stat.additions + stat.deletions === 0;
