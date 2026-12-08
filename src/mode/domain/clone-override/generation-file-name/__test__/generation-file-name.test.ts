import { generationFileName } from '#mode/domain/clone-override/generation-file-name/generation-file-name.ts';

describe('generationFileName', () => {
  it.each([
    [1, 'gen-0000000001.json'],
    [42, 'gen-0000000042.json'],
    [999_999_999, 'gen-0999999999.json'],
  ])('names generation %i as %s', (generation, name) => {
    expect(generationFileName(generation)).toBe(name);
  });
});
