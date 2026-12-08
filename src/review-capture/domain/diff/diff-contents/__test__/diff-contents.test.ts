import { addedRanges } from '#review-capture/domain/diff/added-ranges/added-ranges.ts';
import { decodeText } from '#review-capture/domain/diff/decode-text/decode-text.ts';
import { diffContents } from '#review-capture/domain/diff/diff-contents/diff-contents.ts';
import { diffLines } from '#review-capture/domain/diff/diff-lines/diff-lines.ts';
import { isBinaryContent } from '#review-capture/domain/diff/is-binary-content/is-binary-content.ts';
import { splitLines } from '#review-capture/domain/diff/split-lines/split-lines.ts';

vi.mock('#review-capture/domain/diff/added-ranges/added-ranges.ts');
vi.mock('#review-capture/domain/diff/decode-text/decode-text.ts');
vi.mock('#review-capture/domain/diff/diff-lines/diff-lines.ts');
vi.mock('#review-capture/domain/diff/is-binary-content/is-binary-content.ts');
vi.mock('#review-capture/domain/diff/split-lines/split-lines.ts');

const bytes = (...values: Array<number>): Uint8Array => Uint8Array.from(values);
const BINARY = { binary: true, hunks: [], additions: 0, deletions: 0, newLineCount: 0, addedRanges: [], exact: true };

describe('diffContents', () => {
  beforeEach(() => {
    vi.mocked(isBinaryContent).mockReturnValue(false);
    vi.mocked(decodeText).mockImplementation((content) => String.fromCharCode(...content));
    vi.mocked(splitLines).mockImplementation((text) => (text === '' ? [] : [text]));
    vi.mocked(addedRanges).mockReturnValue([{ start: 1, end: 2 }]);
  });

  it('counts additions, deletions and new lines from the hunks', () => {
    vi.mocked(diffLines).mockReturnValue({
      hunks: [
        { oldStart: 1, oldCount: 2, newStart: 1, newCount: 3, removed: ['a', 'b'], added: ['c', 'd', 'e'] },
        { oldStart: 5, oldCount: 1, newStart: 6, newCount: 0, removed: ['f'], added: [] },
      ],
      exact: false,
    });

    const diff = diffContents(bytes(97), bytes(98));

    expect(diff).toEqual({
      binary: false,
      hunks: expect.any(Array),
      additions: 3,
      deletions: 3,
      newLineCount: 1,
      addedRanges: [{ start: 1, end: 2 }],
      exact: false,
    });
    expect(diffLines).toHaveBeenCalledWith(['a'], ['b']);
  });

  it('treats an absent side as an empty file', () => {
    vi.mocked(diffLines).mockReturnValue({ hunks: [], exact: true });

    diffContents(undefined, bytes(98));

    expect(diffLines).toHaveBeenCalledWith([], ['b']);
    expect(decodeText).toHaveBeenCalledTimes(1);
  });

  it('is binary when either side has a NUL byte', () => {
    vi.mocked(isBinaryContent).mockImplementation((content) => content[0] === 0);

    expect(diffContents(bytes(0), bytes(98))).toEqual(BINARY);
    expect(diffContents(bytes(97), bytes(0))).toEqual(BINARY);
    expect(diffLines).not.toHaveBeenCalled();
  });

  it('is binary when a side is not valid UTF-8', () => {
    vi.mocked(decodeText).mockImplementation((content) => (content[0] === 255 ? undefined : 'x'));

    expect(diffContents(bytes(97), bytes(255))).toEqual(BINARY);
    expect(diffContents(bytes(255), undefined)).toEqual(BINARY);
  });
});
