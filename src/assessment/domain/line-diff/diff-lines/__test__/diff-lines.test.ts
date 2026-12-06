import { diffLines } from '#assessment/domain/line-diff/diff-lines/diff-lines.ts';
import { findUnchangedLines } from '#assessment/domain/line-diff/find-unchanged-lines/find-unchanged-lines.ts';
import { internLines } from '#assessment/domain/line-diff/intern-lines/intern-lines.ts';
import { isBinaryContent } from '#assessment/domain/line-diff/is-binary-content/is-binary-content.ts';
import { splitLines } from '#assessment/domain/line-diff/split-lines/split-lines.ts';

vi.mock('#assessment/domain/line-diff/find-unchanged-lines/find-unchanged-lines.ts');
vi.mock('#assessment/domain/line-diff/intern-lines/intern-lines.ts');
vi.mock('#assessment/domain/line-diff/is-binary-content/is-binary-content.ts');
vi.mock('#assessment/domain/line-diff/split-lines/split-lines.ts');

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const stubSplit = (oldLines: Array<string>, newLines: Array<string>): void => {
  vi.mocked(splitLines).mockReturnValueOnce(oldLines.map(bytes)).mockReturnValueOnce(newLines.map(bytes));
};

describe('diffLines', () => {
  beforeEach(() => {
    vi.mocked(isBinaryContent).mockReturnValue(false);
  });

  it('reports binary content without diffing it', () => {
    vi.mocked(isBinaryContent).mockReturnValueOnce(false).mockReturnValueOnce(true);

    expect(diffLines(bytes('a'), bytes('b'))).toEqual({ added: [], deleted: 0, binary: true });
    expect(splitLines).not.toHaveBeenCalled();
  });

  it('reports binary content found on the old side', () => {
    vi.mocked(isBinaryContent).mockReturnValueOnce(true);

    expect(diffLines(bytes('a'), bytes('b'))).toEqual({ added: [], deleted: 0, binary: true });
  });

  it('does not probe an absent side for binary content', () => {
    stubSplit([], ['x\n']);
    vi.mocked(internLines).mockReturnValue({ old: Int32Array.of(), new: Int32Array.of(0) });
    vi.mocked(findUnchangedLines).mockReturnValue({ old: Uint8Array.of(), new: Uint8Array.of(0) });

    diffLines(undefined, bytes('x\n'));

    expect(isBinaryContent).toHaveBeenCalledTimes(1);
    expect(splitLines).toHaveBeenNthCalledWith(1, new Uint8Array());
  });

  it('treats an absent new side as empty', () => {
    stubSplit(['a\n', 'b\n'], []);
    vi.mocked(internLines).mockReturnValue({ old: Int32Array.of(0, 1), new: Int32Array.of() });
    vi.mocked(findUnchangedLines).mockReturnValue({ old: Uint8Array.of(0, 0), new: Uint8Array.of() });

    expect(diffLines(bytes('a\nb\n'), undefined)).toEqual({ added: [], deleted: 2, binary: false });
    expect(splitLines).toHaveBeenNthCalledWith(2, new Uint8Array());
  });

  it('returns the added lines without terminator and counts the deleted lines', () => {
    stubSplit(['a\n', 'b\n', 'c'], ['a\n', 'X\n', 'c\n', 'Y']);
    vi.mocked(internLines).mockReturnValue({ old: Int32Array.of(0, 1, 2), new: Int32Array.of(0, 3, 4, 5) });
    vi.mocked(findUnchangedLines).mockReturnValue({ old: Uint8Array.of(1, 0, 0), new: Uint8Array.of(1, 0, 0, 0) });

    const diff = diffLines(bytes('old'), bytes('new'));

    expect(diff).toEqual({ added: ['X', 'c', 'Y'], deleted: 2, binary: false });
  });

  it('decodes added lines as UTF-8', () => {
    stubSplit([], ['café\n']);
    vi.mocked(internLines).mockReturnValue({ old: Int32Array.of(), new: Int32Array.of(0) });
    vi.mocked(findUnchangedLines).mockReturnValue({ old: Uint8Array.of(), new: Uint8Array.of(0) });

    expect(diffLines(undefined, bytes('x')).added).toEqual(['café']);
  });
});
