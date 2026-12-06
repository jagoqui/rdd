import { pathExtension } from '#assessment/domain/risk-evidence/path-extension/path-extension.ts';

describe('pathExtension', () => {
  it.each([
    ['tools/run.sh', '.sh'],
    ['archive.tar.gz', '.gz'],
    ['.env', '.env'],
    ['Dockerfile', ''],
    ['dir.d/Makefile', ''],
    ['', ''],
  ])('reads the extension of %o as %o', (path, expected) => {
    expect(pathExtension(path)).toBe(expected);
  });
});
