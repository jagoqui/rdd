import { stemOf } from '#assessment/domain/passive-content/stem-of/stem-of.ts';

describe('stemOf', () => {
  it.each([
    ['guide.md', 'guide'],
    ['archive.tar.gz', 'archive.tar'],
    ['.md', ''],
    ['README', 'README'],
    ['', ''],
  ])('drops the extension of %j leaving %j', (name, expected) => {
    expect(stemOf(name)).toBe(expected);
  });
});
