import { checkinMode } from '#snapshot/domain/candidate-tree/checkin-mode/checkin-mode.ts';
import { createCheckinSettings } from '#testing/mocks/checkin-settings.mock.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createIndexEntry } from '#testing/mocks/index-entry.mock.ts';

const executable = createFileStat({ mode: 0o100755 });
const regular = createFileStat({ mode: 0o100644 });

describe('checkinMode', () => {
  it('keeps a symlink entry when core.symlinks is false', () => {
    const settings = createCheckinSettings({ symlinks: false });

    expect(checkinMode(regular, createIndexEntry({ mode: 0o120000 }), settings)).toBe(0o120000);
    expect(checkinMode(regular, undefined, settings)).toBe(0o100644);
  });

  it('takes the executable bit from the file when core.filemode is true', () => {
    const settings = createCheckinSettings();

    expect(checkinMode(executable, undefined, settings)).toBe(0o100755);
    expect(checkinMode(regular, createIndexEntry({ mode: 0o100755 }), settings)).toBe(0o100644);
  });

  it('keeps the index mode of regular files when core.filemode is false', () => {
    const settings = createCheckinSettings({ trustFileMode: false });

    expect(checkinMode(executable, createIndexEntry({ mode: 0o100644 }), settings)).toBe(0o100644);
    expect(checkinMode(regular, createIndexEntry({ mode: 0o100755 }), settings)).toBe(0o100755);
    expect(checkinMode(executable, createIndexEntry({ mode: 0o160000 }), settings)).toBe(0o100644);
    expect(checkinMode(executable, undefined, settings)).toBe(0o100644);
  });
});
