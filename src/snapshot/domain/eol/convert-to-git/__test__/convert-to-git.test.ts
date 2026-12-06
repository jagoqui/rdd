import { convertToGit } from '#snapshot/domain/eol/convert-to-git/convert-to-git.ts';
import { gatherStats } from '#snapshot/domain/eol/gather-stats/gather-stats.ts';
import { isBinary } from '#snapshot/domain/eol/is-binary/is-binary.ts';

vi.mock('#snapshot/domain/eol/gather-stats/gather-stats.ts');
vi.mock('#snapshot/domain/eol/is-binary/is-binary.ts');

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const text = (data: Uint8Array): string => new TextDecoder().decode(data);
const statsWith = (crlf: number) => ({ nul: 0, lonecr: 0, lonelf: 0, crlf, printable: 10, nonprintable: 0 });

describe('convertToGit', () => {
  it('returns binary and empty data unchanged without inspecting it', async () => {
    const indexHasCrlf = vi.fn(async () => false);

    await expect(convertToGit(bytes('a\r\n'), 'binary', indexHasCrlf)).resolves.toEqual(bytes('a\r\n'));
    await expect(convertToGit(new Uint8Array(), 'text', indexHasCrlf)).resolves.toEqual(new Uint8Array());
    expect(gatherStats).not.toHaveBeenCalled();
  });

  it('returns data without CRLF unchanged', async () => {
    vi.mocked(gatherStats).mockReturnValue(statsWith(0));

    await expect(convertToGit(bytes('a\rb\n'), 'text', vi.fn())).resolves.toEqual(bytes('a\rb\n'));
  });

  it('converts only CRLF pairs for text and keeps lone CRs', async () => {
    vi.mocked(gatherStats).mockReturnValue(statsWith(2));

    await expect(convertToGit(bytes('a\r\nb\rc\r\n'), 'text', vi.fn())).resolves.toSatisfy(
      (out: Uint8Array) => text(out) === 'a\nb\rc\n',
    );
  });

  it('drops every CR for auto text when the index blob has no CRLF', async () => {
    vi.mocked(gatherStats).mockReturnValue(statsWith(2));
    vi.mocked(isBinary).mockReturnValue(false);
    const indexHasCrlf = vi.fn(async () => false);

    await expect(convertToGit(bytes('a\r\nb\r\n'), 'auto', indexHasCrlf)).resolves.toSatisfy(
      (out: Uint8Array) => text(out) === 'a\nb\n',
    );
    expect(indexHasCrlf).toHaveBeenCalledOnce();
  });

  it('keeps auto data that looks binary or whose index blob already has CRLF', async () => {
    vi.mocked(gatherStats).mockReturnValue(statsWith(1));
    vi.mocked(isBinary).mockReturnValueOnce(true).mockReturnValueOnce(false);
    const indexHasCrlf = vi.fn(async () => true);

    await expect(convertToGit(bytes('\0\r\n'), 'auto', indexHasCrlf)).resolves.toEqual(bytes('\0\r\n'));
    expect(indexHasCrlf).not.toHaveBeenCalled();
    await expect(convertToGit(bytes('a\r\n'), 'auto', indexHasCrlf)).resolves.toEqual(bytes('a\r\n'));
  });
});
