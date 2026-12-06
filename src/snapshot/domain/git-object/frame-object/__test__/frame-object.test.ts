import { frameObject } from '#snapshot/domain/git-object/frame-object/frame-object.ts';

describe('frameObject', () => {
  it('prefixes the content with "<type> <size>\\0"', () => {
    expect(Buffer.from(frameObject('blob', new TextEncoder().encode('hi'))).toString('latin1')).toBe('blob 2\0hi');
  });
});
