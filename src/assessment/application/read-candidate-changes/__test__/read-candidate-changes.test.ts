import type { TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import { buildCandidateChange } from '#assessment/application/read-candidate-changes/build-candidate-change/build-candidate-change.ts';
import type {
  CandidateChange,
  ChangedEntryPair,
} from '#assessment/application/read-candidate-changes/candidate-change.model.ts';
import { listChangedEntries } from '#assessment/application/read-candidate-changes/list-changed-entries/list-changed-entries.ts';
import { readCandidateChanges } from '#assessment/application/read-candidate-changes/read-candidate-changes.ts';

vi.mock('#assessment/application/read-candidate-changes/build-candidate-change/build-candidate-change.ts');
vi.mock('#assessment/application/read-candidate-changes/list-changed-entries/list-changed-entries.ts');

const reader: TreeObjectReader = { readTree: vi.fn(), readBlob: vi.fn() };
const pair = (path: string): ChangedEntryPair => ({ path, oldEntry: undefined, newEntry: undefined });
const changeFor = (path: string): CandidateChange => ({
  stat: {
    path,
    additions: 0,
    deletions: 0,
    binary: false,
    generated: false,
    modeOnly: false,
    oldMode: undefined,
    newMode: undefined,
  },
  oldSize: 0,
  newSize: 0,
  readOld: async () => undefined,
  readNew: async () => undefined,
});

describe('readCandidateChanges', () => {
  it('lists the changed entries of the two root trees and builds a change for each, sorted by path', async () => {
    vi.mocked(listChangedEntries).mockResolvedValue([pair('b'), pair('a/z'), pair('a.txt')]);
    vi.mocked(buildCandidateChange).mockImplementation(async (_reader, entryPair) => changeFor(entryPair.path));

    const changes = await readCandidateChanges(reader, 'base-tree', 'candidate-tree');

    expect(listChangedEntries).toHaveBeenCalledWith(reader, 'base-tree', 'candidate-tree', '');
    expect(changes.map((change) => change.stat.path)).toEqual(['a.txt', 'a/z', 'b']);
    expect(buildCandidateChange).toHaveBeenCalledTimes(3);
  });

  it('returns no changes for identical trees', async () => {
    vi.mocked(listChangedEntries).mockResolvedValue([]);

    await expect(readCandidateChanges(reader, 't', 't')).resolves.toEqual([]);
  });
});
