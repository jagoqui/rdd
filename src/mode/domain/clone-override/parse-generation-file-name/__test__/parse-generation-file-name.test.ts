import { parseGenerationFileName } from '#mode/domain/clone-override/parse-generation-file-name/parse-generation-file-name.ts';

describe('parseGenerationFileName', () => {
  it.each([
    ['gen-0000000001.json', 1],
    ['gen-0999999999.json', 999_999_999],
  ])('reads %s as generation %i', (name, generation) => {
    expect(parseGenerationFileName(name)).toBe(generation);
  });

  it.each([
    'asked.json',
    'LOCK',
    '.tmp-0123',
    'gen-0000000000.json',
    'gen-1000000000.json',
    'gen-001.json',
    'gen-00000000001.json',
    'gen-000000000a.json',
    'gen-0000000001.json.tmp',
  ])('ignores %s', (name) => {
    expect(parseGenerationFileName(name)).toBeUndefined();
  });
});
