import { buildFileChanges } from '#review-capture/domain/candidate-context/build-file-changes/build-file-changes.ts';
import { createTreeEntry } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { entryContent } from '#review-capture/domain/candidate-context/entry-content/entry-content.ts';
import { diffContents } from '#review-capture/domain/diff/diff-contents/diff-contents.ts';
import { createFileDiff } from '#review-capture/domain/patch/patch.mock.ts';

vi.mock('#review-capture/domain/candidate-context/entry-content/entry-content.ts');
vi.mock('#review-capture/domain/diff/diff-contents/diff-contents.ts');

const entry = (path: string, id: string, mode = '100644') => createTreeEntry({ path, id, mode });

describe('buildFileChanges', () => {
  beforeEach(() => {
    vi.mocked(entryContent).mockImplementation((tree) => new TextEncoder().encode(tree.id));
    vi.mocked(diffContents).mockReturnValue(createFileDiff({ additions: 1 }));
  });

  it('builds an added, a deleted and a modified change from the sides of each pair', () => {
    const before = entry('m.ts', '1');
    const after = entry('m.ts', '2', '100755');
    const added = entry('a.ts', '3');
    const gone = entry('d.ts', '4');

    const changes = buildFileChanges(
      [
        { path: 'a.ts', after: added },
        { path: 'd.ts', before: gone },
        { path: 'm.ts', before, after },
      ],
      [],
      new Map(),
    );

    expect(changes).toEqual([
      { status: 'added', path: 'a.ts', newMode: '100644', newId: '3', diff: createFileDiff({ additions: 1 }) },
      { status: 'deleted', path: 'd.ts', oldMode: '100644', oldId: '4', diff: createFileDiff({ additions: 1 }) },
      {
        status: 'modified',
        path: 'm.ts',
        oldMode: '100644',
        newMode: '100755',
        oldId: '1',
        newId: '2',
        diff: createFileDiff({ additions: 1 }),
      },
    ]);
  });

  it('diffs the content of each side and nothing for the missing side', () => {
    buildFileChanges([{ path: 'a.ts', after: entry('a.ts', '3') }], [], new Map());
    buildFileChanges([{ path: 'd.ts', before: entry('d.ts', '4') }], [], new Map());

    expect(diffContents).toHaveBeenNthCalledWith(1, undefined, new TextEncoder().encode('3'));
    expect(diffContents).toHaveBeenNthCalledWith(2, new TextEncoder().encode('4'), undefined);
  });

  it('folds a rename into one change at the destination and drops its source', () => {
    const source = entry('old.ts', '5');
    const target = entry('new.ts', '6');

    const changes = buildFileChanges(
      [
        { path: 'new.ts', after: target },
        { path: 'old.ts', before: source },
      ],
      [{ source, target, similarity: 80 }],
      new Map(),
    );

    expect(changes).toEqual([
      {
        status: 'renamed',
        path: 'new.ts',
        oldPath: 'old.ts',
        similarity: 80,
        oldMode: '100644',
        newMode: '100644',
        oldId: '5',
        newId: '6',
        diff: createFileDiff({ additions: 1 }),
      },
    ]);
    expect(diffContents).toHaveBeenCalledWith(new TextEncoder().encode('5'), new TextEncoder().encode('6'));
  });

  it('ignores a pair that carries no side', () => {
    expect(buildFileChanges([{ path: 'x' }], [], new Map())).toEqual([]);
  });
});
