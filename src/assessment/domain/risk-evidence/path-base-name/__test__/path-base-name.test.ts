import { pathBaseName } from '#assessment/domain/risk-evidence/path-base-name/path-base-name.ts';

describe('pathBaseName', () => {
  it.each([
    ['tools/run.sh', 'run.sh'],
    ['run.sh', 'run.sh'],
    ['a/b/', ''],
    ['', ''],
  ])('reads the base name of %o as %o', (path, expected) => {
    expect(pathBaseName(path)).toBe(expected);
  });
});
