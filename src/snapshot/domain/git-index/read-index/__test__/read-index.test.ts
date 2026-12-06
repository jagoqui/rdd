import type { IndexEntry } from '#snapshot/domain/git-index/git-index.model.ts';
import { readIndex } from '#snapshot/domain/git-index/read-index/read-index.ts';
import { readIndexEntry } from '#snapshot/domain/git-index/read-index-entry/read-index-entry.ts';
import { readIndexExtensions } from '#snapshot/domain/git-index/read-index-extensions/read-index-extensions.ts';
import { createIndexEntry } from '#testing/mocks/index-entry.mock.ts';

vi.mock('#snapshot/domain/git-index/read-index-entry/read-index-entry.ts');
vi.mock('#snapshot/domain/git-index/read-index-extensions/read-index-extensions.ts');

const header = (signature: string, version: number, count: number, totalLength = 64): Uint8Array => {
  const data = new Uint8Array(totalLength);
  const view = new DataView(data.buffer);
  data.set(Buffer.from(signature), 0);
  view.setUint32(4, version);
  view.setUint32(8, count);
  return data;
};

describe('readIndex', () => {
  it('reads every entry, chaining offsets and previous paths, then the extensions', () => {
    const first: IndexEntry = createIndexEntry({ path: 'a' });
    const second: IndexEntry = createIndexEntry({ path: 'b' });
    vi.mocked(readIndexEntry)
      .mockReturnValueOnce({ entry: first, path: { bytes: new Uint8Array([0x61]), next: 20 } })
      .mockReturnValueOnce({ entry: second, path: { bytes: new Uint8Array([0x62]), next: 30 } });
    vi.mocked(readIndexExtensions).mockReturnValue(['TREE']);
    const data = header('DIRC', 4, 2);

    const index = readIndex(data);

    expect(index).toEqual({ version: 4, entries: [first, second], ignoredExtensions: ['TREE'] });
    expect(readIndexEntry).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ version: 4, end: 44 }),
      12,
      new Uint8Array(),
    );
    expect(readIndexEntry).toHaveBeenNthCalledWith(2, expect.anything(), 20, new Uint8Array([0x61]));
    expect(readIndexExtensions).toHaveBeenCalledWith(expect.anything(), 30);
  });

  it.each([
    ['a wrong signature', header('DIRX', 2, 0)],
    ['a file shorter than header and checksum', header('DIRC', 2, 0, 31)],
  ])('rejects %s', (_, data) => {
    expect(() => readIndex(data)).toThrow('not a git index (missing DIRC signature)');
  });

  it.each([1, 5])('refuses index version %i', (version) => {
    expect(() => readIndex(header('DIRC', version, 0))).toThrow(
      expect.objectContaining({ feature: 'index-version', detail: String(version) }),
    );
  });
});
