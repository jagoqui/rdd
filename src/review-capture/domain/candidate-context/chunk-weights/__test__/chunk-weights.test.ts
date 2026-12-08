import { bytesOf } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { chunkWeights } from '#review-capture/domain/candidate-context/chunk-weights/chunk-weights.ts';

describe('chunkWeights', () => {
  it('weighs each line by its bytes and adds repeated lines', () => {
    expect(chunkWeights(bytesOf('ab\ncd\nab\n'), true)).toEqual(
      new Map([
        ['ab\n', 6],
        ['cd\n', 3],
      ]),
    );
  });

  it('keeps a final line without a newline', () => {
    expect(chunkWeights(bytesOf('ab\ncd'), true)).toEqual(
      new Map([
        ['ab\n', 3],
        ['cd', 2],
      ]),
    );
  });

  it('skips a carriage return before a newline in text, like git', () => {
    expect(chunkWeights(bytesOf('a\r\n'), true)).toEqual(new Map([['a\n', 2]]));
  });

  it('keeps a lone carriage return and every carriage return in binary content', () => {
    expect(chunkWeights(bytesOf('a\rb\n'), true)).toEqual(new Map([['a\rb\n', 4]]));
    expect(chunkWeights(bytesOf('a\r\n'), false)).toEqual(new Map([['a\r\n', 3]]));
  });

  it('splits a long line every 64 bytes', () => {
    expect(chunkWeights(bytesOf(`${'x'.repeat(100)}\n`), true)).toEqual(
      new Map([
        ['x'.repeat(64), 64],
        [`${'x'.repeat(36)}\n`, 37],
      ]),
    );
  });

  it('is empty for empty content', () => {
    expect(chunkWeights(new Uint8Array(), true).size).toBe(0);
  });
});
