import type { FileStat } from '#snapshot/domain/file-stat/file-stat.model.ts';
import type { CheckinSettings } from '#snapshot/domain/git-config/git-config.model.ts';
import type { IndexEntry } from '#snapshot/domain/git-index/git-index.model.ts';
import {
  EXECUTABLE_BIT,
  MODE_EXECUTABLE,
  MODE_FILE,
  MODE_SYMLINK,
} from '#snapshot/domain/git-object/git-object.constants.ts';

const isRegularMode = (mode: number): boolean => mode === MODE_FILE || mode === MODE_EXECUTABLE;

// git read-cache.c ce_mode_from_stat: core.symlinks=false keeps symlink entries, core.filemode=false keeps the index mode.
export const checkinMode = (stat: FileStat, stage0: IndexEntry | undefined, settings: CheckinSettings): number => {
  if (!settings.symlinks && stage0?.mode === MODE_SYMLINK) {
    return MODE_SYMLINK;
  }
  if (settings.trustFileMode) {
    return (stat.mode & EXECUTABLE_BIT) === 0 ? MODE_FILE : MODE_EXECUTABLE;
  }
  return stage0 !== undefined && isRegularMode(stage0.mode) ? stage0.mode : MODE_FILE;
};
