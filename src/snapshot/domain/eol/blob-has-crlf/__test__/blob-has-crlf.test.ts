import { blobHasCrlf } from '#snapshot/domain/eol/blob-has-crlf/blob-has-crlf.ts';
import { gatherStats } from '#snapshot/domain/eol/gather-stats/gather-stats.ts';
import { isBinary } from '#snapshot/domain/eol/is-binary/is-binary.ts';

vi.mock('#snapshot/domain/eol/gather-stats/gather-stats.ts');
vi.mock('#snapshot/domain/eol/is-binary/is-binary.ts');

const textStats = { nul: 0, lonecr: 0, lonelf: 0, crlf: 1, printable: 3, nonprintable: 0 };
const crlfBlob = new Uint8Array([0x61, 0x0d, 0x0a]);

describe('blobHasCrlf', () => {
  it('skips the statistics when the blob has no CR', () => {
    expect(blobHasCrlf(new Uint8Array([0x61, 0x0a]))).toBe(false);
    expect(gatherStats).not.toHaveBeenCalled();
  });

  it('is true for a text blob with CRLF', () => {
    vi.mocked(gatherStats).mockReturnValue(textStats);
    vi.mocked(isBinary).mockReturnValue(false);

    expect(blobHasCrlf(crlfBlob)).toBe(true);
  });

  it('is false for binary blobs and for text without CRLF', () => {
    vi.mocked(gatherStats).mockReturnValue(textStats);
    vi.mocked(isBinary).mockReturnValue(true);
    expect(blobHasCrlf(crlfBlob)).toBe(false);

    vi.mocked(gatherStats).mockReturnValue({ ...textStats, crlf: 0, lonecr: 1 });
    vi.mocked(isBinary).mockReturnValue(false);
    expect(blobHasCrlf(crlfBlob)).toBe(false);
  });
});
