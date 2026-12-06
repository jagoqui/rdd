import type { TreeObjectEntry, TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import { buildCandidateChange } from '#assessment/application/read-candidate-changes/build-candidate-change/build-candidate-change.ts';
import { diffLines } from '#assessment/domain/line-diff/diff-lines/diff-lines.ts';
import { isGeneratedGoldenPath } from '#assessment/domain/line-diff/is-generated-golden-path/is-generated-golden-path.ts';

vi.mock('#assessment/domain/line-diff/diff-lines/diff-lines.ts');
vi.mock('#assessment/domain/line-diff/is-generated-golden-path/is-generated-golden-path.ts');

const FILE = 0o100644;
const EXECUTABLE = 0o100755;
const GITLINK = 0o160000;

const entry = (oid: string, mode = FILE): TreeObjectEntry => ({ name: 'n', mode, oid });
const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const readerOf = (blobs: Record<string, Uint8Array>) => {
  const readBlob = vi.fn(async (oid: string) => blobs[oid] ?? new Uint8Array());
  const reader: TreeObjectReader = { readTree: vi.fn(), readBlob };
  return { reader, readBlob };
};

describe('buildCandidateChange', () => {
  beforeEach(() => {
    vi.mocked(isGeneratedGoldenPath).mockReturnValue(false);
    vi.mocked(diffLines).mockReturnValue({ added: ['x', 'y'], deleted: 1, binary: false });
  });

  it('fills the stat from the line diff and knows both sizes', async () => {
    const { reader } = readerOf({ o: bytes('abc'), n: bytes('abcdef') });

    const change = await buildCandidateChange(reader, { path: 'a.txt', oldEntry: entry('o'), newEntry: entry('n') });

    expect(change.stat).toEqual({
      path: 'a.txt',
      additions: 2,
      deletions: 1,
      binary: false,
      generated: false,
      modeOnly: false,
      oldMode: FILE,
      newMode: FILE,
    });
    expect([change.oldSize, change.newSize]).toEqual([3, 6]);
    expect(diffLines).toHaveBeenCalledWith(bytes('abc'), bytes('abcdef'));
  });

  it('reads blobs again on demand and returns undefined for an absent side', async () => {
    const { reader, readBlob } = readerOf({ n: bytes('new') });

    const change = await buildCandidateChange(reader, { path: 'a', oldEntry: undefined, newEntry: entry('n') });
    readBlob.mockClear();

    await expect(change.readOld()).resolves.toBeUndefined();
    await expect(change.readNew()).resolves.toEqual(bytes('new'));
    expect(readBlob).toHaveBeenCalledTimes(1);
    expect(change.stat.oldMode).toBeUndefined();
    expect(change.oldSize).toBe(0);
  });

  it('zeroes the line counts of a binary change', async () => {
    vi.mocked(diffLines).mockReturnValue({ added: [], deleted: 0, binary: true });
    const { reader } = readerOf({});

    const { stat } = await buildCandidateChange(reader, { path: 'b.bin', oldEntry: entry('o'), newEntry: entry('n') });

    expect([stat.additions, stat.deletions, stat.binary]).toEqual([0, 0, true]);
  });

  it('zeroes the line counts of a generated golden file', async () => {
    vi.mocked(isGeneratedGoldenPath).mockReturnValue(true);
    const { reader } = readerOf({});

    const { stat } = await buildCandidateChange(reader, { path: 'g', oldEntry: entry('o'), newEntry: entry('n') });

    expect([stat.additions, stat.deletions, stat.generated, stat.binary]).toEqual([0, 0, true, false]);
    expect(isGeneratedGoldenPath).toHaveBeenCalledWith('g');
  });
});

describe('buildCandidateChange for mode changes and gitlinks', () => {
  beforeEach(() => {
    vi.mocked(isGeneratedGoldenPath).mockReturnValue(false);
    vi.mocked(diffLines).mockReturnValue({ added: ['x', 'y'], deleted: 1, binary: false });
  });

  it('treats an unchanged object under a new mode as mode only, reading it once', async () => {
    const { reader, readBlob } = readerOf({ o: bytes('same') });

    const change = await buildCandidateChange(reader, {
      path: 'run.sh',
      oldEntry: entry('o'),
      newEntry: entry('o', EXECUTABLE),
    });

    expect(change.stat).toEqual({
      path: 'run.sh',
      additions: 0,
      deletions: 0,
      binary: false,
      generated: false,
      modeOnly: true,
      oldMode: FILE,
      newMode: EXECUTABLE,
    });
    expect([change.oldSize, change.newSize]).toEqual([4, 4]);
    expect(diffLines).not.toHaveBeenCalled();
    expect(readBlob).toHaveBeenCalledTimes(1);
  });

  it('describes a gitlink by its subproject line like git does', async () => {
    const { reader, readBlob } = readerOf({});

    const change = await buildCandidateChange(reader, {
      path: 'sub',
      oldEntry: undefined,
      newEntry: entry('abc123', GITLINK),
    });

    const expected = bytes('Subproject commit abc123\n');
    expect(diffLines).toHaveBeenCalledWith(undefined, expected);
    expect(change.newSize).toBe(expected.length);
    await expect(change.readNew()).resolves.toEqual(expected);
    expect(readBlob).not.toHaveBeenCalled();
    expect(change.stat.newMode).toBe(GITLINK);
  });
});
