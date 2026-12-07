import { readJsonFile } from '#reviewer-backend/infrastructure/local-reviewer-settings-source/read-json-file/read-json-file.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

const PATH = '/h/.rdd/reviewer.json';
const LIMIT = 100;

describe('readJsonFile', () => {
  it('is absent when the file does not exist', async () => {
    await expect(readJsonFile(createRepositoryFsMock(), PATH, LIMIT)).resolves.toEqual({ kind: 'absent' });
  });

  it('parses a regular file', async () => {
    const fs = createRepositoryFsMock({ files: { [PATH]: '{"a":1}' }, stats: { [PATH]: createFileStat({ size: 7 }) } });

    await expect(readJsonFile(fs, PATH, LIMIT)).resolves.toEqual({ kind: 'valid', value: { a: 1 } });
  });

  it.each([
    ['a symlink', createFileStat({ kind: 'symlink' })],
    ['a directory', createFileStat({ kind: 'directory' })],
    ['a file over the limit', createFileStat({ size: LIMIT + 1 })],
  ])('is invalid for %s and never reads it', async (_label, stat) => {
    const fs = createRepositoryFsMock({ files: { [PATH]: '{}' }, stats: { [PATH]: stat } });

    await expect(readJsonFile(fs, PATH, LIMIT)).resolves.toEqual({ kind: 'invalid' });
    expect(fs.readFile).not.toHaveBeenCalled();
  });

  it('is invalid when the content is not JSON', async () => {
    const fs = createRepositoryFsMock({ files: { [PATH]: '{nope' }, stats: { [PATH]: createFileStat() } });

    await expect(readJsonFile(fs, PATH, LIMIT)).resolves.toEqual({ kind: 'invalid' });
  });

  it('is invalid when the file cannot be read', async () => {
    const fs = createRepositoryFsMock({ stats: { [PATH]: createFileStat() } });

    await expect(readJsonFile(fs, PATH, LIMIT)).resolves.toEqual({ kind: 'invalid' });
  });
});
