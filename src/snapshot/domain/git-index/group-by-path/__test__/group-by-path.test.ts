import { groupByPath } from '#snapshot/domain/git-index/group-by-path/group-by-path.ts';
import { createIndexEntry } from '#testing/mocks/index-entry.mock.ts';

describe('groupByPath', () => {
  it('groups consecutive stages of the same path', () => {
    const a1 = createIndexEntry({ path: 'a', stage: 1 });
    const a2 = createIndexEntry({ path: 'a', stage: 2 });
    const b0 = createIndexEntry({ path: 'b' });

    expect(groupByPath([a1, a2, b0])).toEqual([[a1, a2], [b0]]);
    expect(groupByPath([])).toEqual([]);
  });
});
