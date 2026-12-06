import { statMatchesEntry } from '#snapshot/domain/candidate-tree/stat-matches-entry/stat-matches-entry.ts';
import type { FileStat } from '#snapshot/domain/file-stat/file-stat.model.ts';
import type { IndexEntry } from '#snapshot/domain/git-index/git-index.model.ts';
import { createCheckinSettings } from '#testing/mocks/checkin-settings.mock.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createIndexEntry } from '#testing/mocks/index-entry.mock.ts';

const settings = createCheckinSettings();

describe('statMatchesEntry', () => {
  it('matches identical stat data', () => {
    expect(statMatchesEntry(createFileStat(), createIndexEntry(), settings)).toBe(true);
  });

  it.each<[string, Partial<FileStat>, Partial<IndexEntry>]>([
    ['a symlink replacing a file', { kind: 'symlink' }, {}],
    ['a file replacing a symlink', {}, { mode: 0o120000 }],
    ['a gained executable bit', { mode: 0o100755 }, {}],
    ['mtime seconds', { mtimeSec: 1 }, {}],
    ['mtime nanoseconds', { mtimeNsec: 1 }, {}],
    ['ctime seconds', { ctimeSec: 1 }, {}],
    ['ctime nanoseconds', { ctimeNsec: 1 }, {}],
    ['inode', { ino: 9 }, {}],
    ['uid', { uid: 9 }, {}],
    ['gid', { gid: 9 }, {}],
    ['size', { size: 9 }, {}],
  ])('detects a change in %s', (_, stat, entry) => {
    expect(statMatchesEntry(createFileStat(stat), createIndexEntry(entry), settings)).toBe(false);
  });

  it('matches a symlink entry against a symlink', () => {
    expect(statMatchesEntry(createFileStat({ kind: 'symlink' }), createIndexEntry({ mode: 0o120000 }), settings)).toBe(
      true,
    );
  });

  it('ignores the executable bit without core.filemode and on non-files', () => {
    const stat = createFileStat({ mode: 0o100755 });

    expect(statMatchesEntry(stat, createIndexEntry(), createCheckinSettings({ trustFileMode: false }))).toBe(true);
    expect(statMatchesEntry({ ...stat, kind: 'other' }, createIndexEntry(), settings)).toBe(true);
  });

  it('ignores ctime without core.trustctime', () => {
    const stat = createFileStat({ ctimeSec: 1 });

    expect(statMatchesEntry(stat, createIndexEntry(), createCheckinSettings({ trustCtime: false }))).toBe(true);
  });
});
