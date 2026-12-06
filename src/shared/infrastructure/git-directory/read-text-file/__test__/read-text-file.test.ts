import { readTextFile } from '#shared/infrastructure/git-directory/read-text-file/read-text-file.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

describe('readTextFile', () => {
  it('decodes an existing file as UTF-8 and answers undefined for a missing one', async () => {
    const fs = createRepositoryFsMock({ files: { '/a': 'héllo' } });

    await expect(readTextFile(fs, '/a')).resolves.toBe('héllo');
    await expect(readTextFile(fs, '/missing')).resolves.toBeUndefined();
  });
});
