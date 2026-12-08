import { join } from 'node:path';

import { refreshDirectory } from '#snapshot/application/refresh-entry/refresh-directory/refresh-directory.ts';
import { refreshEntryGroup } from '#snapshot/application/refresh-entry/refresh-entry-group/refresh-entry-group.ts';
import { rehashEntry } from '#snapshot/application/refresh-entry/rehash-entry/rehash-entry.ts';
import { statMatchesEntry } from '#snapshot/domain/candidate-tree/stat-matches-entry/stat-matches-entry.ts';
import type { IndexEntryGroup } from '#snapshot/domain/git-index/git-index.model.ts';
import { isRacyEntry } from '#snapshot/domain/git-index/is-racy-entry/is-racy-entry.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createIndexEntry } from '#testing/mocks/index-entry.mock.ts';
import { createRefreshContext } from '#testing/mocks/refresh-context.mock.ts';

vi.mock('#snapshot/application/refresh-entry/refresh-directory/refresh-directory.ts');
vi.mock('#snapshot/application/refresh-entry/rehash-entry/rehash-entry.ts');
vi.mock('#snapshot/domain/candidate-tree/stat-matches-entry/stat-matches-entry.ts');
vi.mock('#snapshot/domain/git-index/is-racy-entry/is-racy-entry.ts');

const ABSOLUTE = join('/repo', 'dir', 'a.txt');
const entry = createIndexEntry({ path: 'dir/a.txt', oid: 'cached' });
const rehashed = { path: 'dir/a.txt', mode: 0o100644, oid: 'rehashed', skipWorktree: false };

const contextWithStat = (stat = createFileStat()) => {
  const mocks = createRefreshContext();
  mocks.fs.lstat.mockResolvedValue(stat);
  return mocks;
};

describe('refreshEntryGroup', () => {
  beforeEach(() => {
    vi.mocked(rehashEntry).mockResolvedValue(rehashed);
    vi.mocked(isRacyEntry).mockReturnValue(false);
    vi.mocked(statMatchesEntry).mockReturnValue(true);
  });

  it.each([
    ['skip-worktree', { skipWorktree: true }, true],
    ['assume-valid', { assumeValid: true }, false],
  ])('keeps a %s entry without touching the worktree', async (_, flags, skipWorktree) => {
    const { context, fs } = createRefreshContext();

    await expect(refreshEntryGroup(context, [createIndexEntry({ ...flags, oid: 'k' })])).resolves.toMatchObject({
      oid: 'k',
      skipWorktree,
    });
    expect(fs.lstat).not.toHaveBeenCalled();
  });

  it('drops a path under a symlinked directory without reading it', async () => {
    const { context, fs, leadingDirectoriesAreReal } = createRefreshContext();
    leadingDirectoriesAreReal.mockResolvedValue(false);

    await expect(refreshEntryGroup(context, [entry])).resolves.toBeUndefined();
    expect(leadingDirectoriesAreReal).toHaveBeenCalledWith('dir/a.txt');
    expect(fs.lstat).not.toHaveBeenCalled();
  });

  it('delegates directories to the gitlink check', async () => {
    const { context } = contextWithStat(createFileStat({ kind: 'directory' }));
    vi.mocked(refreshDirectory).mockResolvedValue(undefined);

    await expect(refreshEntryGroup(context, [entry])).resolves.toBeUndefined();
    expect(refreshDirectory).toHaveBeenCalledWith(context, 'dir/a.txt', ABSOLUTE, entry);
  });

  it.each([
    ['missing', undefined],
    ['special', createFileStat({ kind: 'other' })],
  ])('drops a %s path', async (_, stat) => {
    const { context, fs } = createRefreshContext();
    fs.lstat.mockResolvedValue(stat);

    await expect(refreshEntryGroup(context, [entry])).resolves.toBeUndefined();
    expect(rehashEntry).not.toHaveBeenCalled();
  });

  it('keeps the cached oid when the stat data still matches', async () => {
    const { context } = contextWithStat();

    await expect(refreshEntryGroup(context, [entry])).resolves.toEqual({
      path: 'dir/a.txt',
      mode: 0o100644,
      oid: 'cached',
      skipWorktree: false,
    });
    expect(rehashEntry).not.toHaveBeenCalled();
  });

  it.each<[string, () => unknown, IndexEntryGroup]>([
    ['the stat data changed', () => vi.mocked(statMatchesEntry).mockReturnValue(false), [entry]],
    ['the entry is racy', () => vi.mocked(isRacyEntry).mockReturnValue(true), [entry]],
    ['the entry is intent-to-add', () => undefined, [createIndexEntry({ path: 'dir/a.txt', intentToAdd: true })]],
    ['there is no stage 0', () => undefined, [createIndexEntry({ path: 'dir/a.txt', stage: 2 })]],
  ])('rehashes when %s', async (_, arrange, group) => {
    arrange();
    const stat = createFileStat();
    const { context } = contextWithStat(stat);

    await expect(refreshEntryGroup(context, group)).resolves.toBe(rehashed);
    expect(rehashEntry).toHaveBeenCalledWith(
      context,
      expect.objectContaining({ path: 'dir/a.txt', absolute: ABSOLUTE, stat, group }),
    );
  });
});
