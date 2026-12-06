import type { FileStat, StatData } from '#snapshot/domain/file-stat/file-stat.model.ts';

// git read-cache.c is_racy_timestamp: an entry not older than the index file must be rehashed.
export const isRacyEntry = (indexStat: FileStat | undefined, entry: StatData): boolean =>
  indexStat !== undefined &&
  indexStat.mtimeSec !== 0 &&
  (indexStat.mtimeSec < entry.mtimeSec ||
    (indexStat.mtimeSec === entry.mtimeSec && indexStat.mtimeNsec <= entry.mtimeNsec));
