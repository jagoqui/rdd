import { isRacyEntry } from '#snapshot/domain/git-index/is-racy-entry/is-racy-entry.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createIndexEntry } from '#testing/mocks/index-entry.mock.ts';

const entry = createIndexEntry({ mtimeSec: 100, mtimeNsec: 50 });

describe('isRacyEntry', () => {
  it.each([
    ['there is no index stat', undefined, false],
    ['the index mtime is unknown (0)', createFileStat({ mtimeSec: 0 }), false],
    ['the index is newer', createFileStat({ mtimeSec: 101, mtimeNsec: 0 }), false],
    ['the index is older', createFileStat({ mtimeSec: 99 }), true],
    ['same second and the entry is not older', createFileStat({ mtimeSec: 100, mtimeNsec: 50 }), true],
    ['same second and the entry is older', createFileStat({ mtimeSec: 100, mtimeNsec: 51 }), false],
  ])('when %s', (_, indexStat, expected) => {
    expect(isRacyEntry(indexStat, entry)).toBe(expected);
  });
});
