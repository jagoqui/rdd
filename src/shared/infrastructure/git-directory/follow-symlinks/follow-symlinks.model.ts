import type { FileStat } from '#shared/domain/file-stat/file-stat.model.ts';

export interface FollowedEntry {
  readonly path: string;
  readonly stat: FileStat;
}
