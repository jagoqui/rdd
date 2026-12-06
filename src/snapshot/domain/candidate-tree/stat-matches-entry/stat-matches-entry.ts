import type { FileStat } from '#snapshot/domain/file-stat/file-stat.model.ts';
import type { CheckinSettings } from '#snapshot/domain/git-config/git-config.model.ts';
import type { IndexEntry } from '#snapshot/domain/git-index/git-index.model.ts';
import { EXECUTABLE_BIT, MODE_EXECUTABLE, MODE_SYMLINK } from '#snapshot/domain/git-object/git-object.constants.ts';

const sameType = (stat: FileStat, entry: IndexEntry): boolean =>
  stat.kind === 'symlink' ? entry.mode === MODE_SYMLINK : entry.mode !== MODE_SYMLINK;

const sameExecutableBit = (stat: FileStat, entry: IndexEntry, settings: CheckinSettings): boolean =>
  !settings.trustFileMode ||
  stat.kind !== 'file' ||
  ((stat.mode & EXECUTABLE_BIT) !== 0) === (entry.mode === MODE_EXECUTABLE);

const sameCtime = (stat: FileStat, entry: IndexEntry, settings: CheckinSettings): boolean =>
  !settings.trustCtime || (stat.ctimeSec === entry.ctimeSec && stat.ctimeNsec === entry.ctimeNsec);

// git read-cache.c ie_match_stat: the cached oid is reused only when every stat field matches.
export const statMatchesEntry = (stat: FileStat, entry: IndexEntry, settings: CheckinSettings): boolean =>
  sameType(stat, entry) &&
  sameExecutableBit(stat, entry, settings) &&
  stat.mtimeSec === entry.mtimeSec &&
  stat.mtimeNsec === entry.mtimeNsec &&
  sameCtime(stat, entry, settings) &&
  stat.ino === entry.ino &&
  stat.uid === entry.uid &&
  stat.gid === entry.gid &&
  stat.size === entry.size;
