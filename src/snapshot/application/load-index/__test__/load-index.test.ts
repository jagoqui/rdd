import { join } from 'node:path';

import { loadIndex } from '#snapshot/application/load-index/load-index.ts';
import { readIndex } from '#snapshot/domain/git-index/read-index/read-index.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createIndexEntry } from '#testing/mocks/index-entry.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#snapshot/domain/git-index/read-index/read-index.ts');

describe('loadIndex', () => {
  it('returns no entries and no stat when the repository has no index', async () => {
    await expect(loadIndex(createRepositoryFsMock(), '/git')).resolves.toEqual({ entries: [], stat: undefined });
  });

  it('parses the index and keeps its stat data for the racy-git check', async () => {
    const indexPath = join('/git', 'index');
    const stat = createFileStat({ mtimeSec: 42 });
    const fs = createRepositoryFsMock({ files: { [indexPath]: 'DIRC' }, stats: { [indexPath]: stat } });
    const entries = [createIndexEntry()];
    vi.mocked(readIndex).mockReturnValue({ version: 2, entries, ignoredExtensions: [] });

    await expect(loadIndex(fs, '/git')).resolves.toEqual({ entries, stat });
    expect(readIndex).toHaveBeenCalledWith(new TextEncoder().encode('DIRC'));
  });
});
