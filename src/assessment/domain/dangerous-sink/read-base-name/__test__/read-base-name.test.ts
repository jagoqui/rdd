import { readBaseName } from '#assessment/domain/dangerous-sink/read-base-name/read-base-name.ts';

describe('readBaseName', () => {
  it.each([
    ['src/deep/client.go', 'client.go'],
    ['client.go', 'client.go'],
    ['dir/', ''],
  ])('reads the last segment of %s as %j', (path, expected) => {
    expect(readBaseName(path)).toBe(expected);
  });
});
