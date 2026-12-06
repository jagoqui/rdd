import { decodeIndexPath } from '#snapshot/domain/git-index/decode-index-path/decode-index-path.ts';
import type { IndexCursor, IndexVersion } from '#snapshot/domain/git-index/git-index.model.ts';
import { readEntryPath } from '#snapshot/domain/git-index/read-entry-path/read-entry-path.ts';
import { readIndexEntry } from '#snapshot/domain/git-index/read-index-entry/read-index-entry.ts';

vi.mock('#snapshot/domain/git-index/read-entry-path/read-entry-path.ts');
vi.mock('#snapshot/domain/git-index/decode-index-path/decode-index-path.ts');

const OID = 'cd'.repeat(20);

const entryBytes = (flags: number, extendedFlags?: number): Uint8Array => {
  const view = new DataView(new ArrayBuffer(80));
  for (const [field, value] of [11, 12, 13, 14, 15, 16, 0o100755, 17, 18, 19].entries()) {
    view.setUint32(field * 4, value);
  }
  for (const [index, byte] of Buffer.from(OID, 'hex').entries()) {
    view.setUint8(40 + index, byte);
  }
  view.setUint16(60, flags);
  if (extendedFlags !== undefined) {
    view.setUint16(62, extendedFlags);
  }
  return new Uint8Array(view.buffer);
};

const cursorFor = (version: IndexVersion, data: Uint8Array, end = data.length): IndexCursor => ({
  data,
  view: new DataView(data.buffer),
  version,
  end,
});

describe('readIndexEntry', () => {
  beforeEach(() => {
    vi.mocked(readEntryPath).mockReturnValue({ bytes: new Uint8Array([0x61]), next: 72 });
    vi.mocked(decodeIndexPath).mockReturnValue('a');
  });

  it('decodes the stat fields, oid, stage and assume-valid flag of a v2 entry', () => {
    const cursor = cursorFor(2, entryBytes(0x8000 | 0x2000));
    const previous = new Uint8Array([0x7a]);

    const read = readIndexEntry(cursor, 0, previous);

    expect(readEntryPath).toHaveBeenCalledWith(cursor, 0, 62, previous);
    expect(read.path.next).toBe(72);
    expect(read.entry).toEqual({
      path: 'a',
      oid: OID,
      mode: 0o100755,
      stage: 2,
      assumeValid: true,
      skipWorktree: false,
      intentToAdd: false,
      ctimeSec: 11,
      ctimeNsec: 12,
      mtimeSec: 13,
      mtimeNsec: 14,
      dev: 15,
      ino: 16,
      uid: 17,
      gid: 18,
      size: 19,
    });
  });

  it('reads the extended flags of a v3 entry and starts the path after them', () => {
    const cursor = cursorFor(3, entryBytes(0x4000, 0x4000 | 0x2000));

    const read = readIndexEntry(cursor, 0, new Uint8Array());

    expect(readEntryPath).toHaveBeenCalledWith(cursor, 0, 64, new Uint8Array());
    expect(read.entry).toMatchObject({ skipWorktree: true, intentToAdd: true, assumeValid: false, stage: 0 });
  });

  it('rejects the extended flag in an index v2', () => {
    expect(() => readIndexEntry(cursorFor(2, entryBytes(0x4000)), 0, new Uint8Array())).toThrow(
      'extended index entry flag in an index v2',
    );
  });

  it('rejects an entry that does not fit before the checksum', () => {
    expect(() => readIndexEntry(cursorFor(2, entryBytes(0), 61), 0, new Uint8Array())).toThrow('truncated or corrupt');
  });
});
