import { bytesOf } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { chunkWeights } from '#review-capture/domain/candidate-context/chunk-weights/chunk-weights.ts';
import { similarityScore } from '#review-capture/domain/candidate-context/similarity-score/similarity-score.ts';
import { isBinaryContent } from '#review-capture/domain/diff/is-binary-content/is-binary-content.ts';

vi.mock('#review-capture/domain/candidate-context/chunk-weights/chunk-weights.ts');
vi.mock('#review-capture/domain/diff/is-binary-content/is-binary-content.ts');

describe('similarityScore', () => {
  beforeEach(() => {
    vi.mocked(isBinaryContent).mockReturnValue(false);
  });

  it('scores the shared bytes against the larger file on a 60000 scale', () => {
    vi.mocked(chunkWeights).mockImplementation((bytes) =>
      bytes[0] === 0
        ? new Map([
            ['one\n', 34],
            ['eight\n', 6],
          ])
        : new Map([
            ['one\n', 34],
            ['EIGHT\n', 6],
          ]),
    );

    expect(similarityScore(new Uint8Array(40), new Uint8Array(40).fill(1))).toBe(51000);
  });

  it('counts the smaller weight of a chunk both files share', () => {
    vi.mocked(chunkWeights).mockImplementation((bytes) => new Map([['x', bytes.length === 10 ? 10 : 4]]));

    expect(similarityScore(new Uint8Array(10), new Uint8Array(12).fill(1))).toBe(Math.floor((4 * 60000) / 12));
  });

  it('is zero when the sizes differ too much to reach 50 percent', () => {
    expect(similarityScore(new Uint8Array(10), new Uint8Array(100))).toBe(0);
    expect(chunkWeights).not.toHaveBeenCalled();
  });

  it('is zero for an empty target', () => {
    vi.mocked(chunkWeights).mockReturnValue(new Map());

    expect(similarityScore(bytesOf('abc'), new Uint8Array())).toBe(0);
  });

  it('is zero for two empty files', () => {
    vi.mocked(chunkWeights).mockReturnValue(new Map());

    expect(similarityScore(new Uint8Array(), new Uint8Array())).toBe(0);
  });

  it('chunks each side as text unless it is binary', () => {
    vi.mocked(chunkWeights).mockReturnValue(new Map());
    vi.mocked(isBinaryContent).mockImplementation((bytes) => bytes[0] === 0);
    const binary = Uint8Array.from([0, 1]);
    const text = Uint8Array.from([5, 1]);

    similarityScore(binary, text);

    expect(chunkWeights).toHaveBeenCalledWith(binary, false);
    expect(chunkWeights).toHaveBeenCalledWith(text, true);
  });

  it('is 60000 for identical content', () => {
    vi.mocked(chunkWeights).mockReturnValue(new Map([['a', 5]]));

    expect(similarityScore(new Uint8Array(5), new Uint8Array(5))).toBe(60000);
  });
});
