import { readFileExtension } from '#assessment/domain/dangerous-sink/read-file-extension/read-file-extension.ts';

describe('readFileExtension', () => {
  it.each([
    ['src/client.go', '.go'],
    ['src/Client.TS', '.TS'],
    ['archive.tar.gz', '.gz'],
    ['.env', '.env'],
    ['Makefile', ''],
    ['dir.d/Makefile', ''],
    ['dir.d/', ''],
    ['trailing.', '.'],
  ])('reads the extension of %s as %j, after the last dot of the last segment', (path, expected) => {
    expect(readFileExtension(path)).toBe(expected);
  });
});
