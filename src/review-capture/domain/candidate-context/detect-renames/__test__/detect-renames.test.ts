import { createTreeEntry } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import type { EntryPair, TreeEntry } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import { detectRenames } from '#review-capture/domain/candidate-context/detect-renames/detect-renames.ts';
import { entryClass } from '#review-capture/domain/candidate-context/entry-class/entry-class.ts';
import { entryContent } from '#review-capture/domain/candidate-context/entry-content/entry-content.ts';
import { similarityScore } from '#review-capture/domain/candidate-context/similarity-score/similarity-score.ts';

vi.mock('#review-capture/domain/candidate-context/entry-class/entry-class.ts');
vi.mock('#review-capture/domain/candidate-context/entry-content/entry-content.ts');
vi.mock('#review-capture/domain/candidate-context/similarity-score/similarity-score.ts');

const deleted = (path: string, id: string, mode = '100644'): EntryPair => ({
  path,
  before: createTreeEntry({ path, id, mode }),
});
const added = (path: string, id: string, mode = '100644'): EntryPair => ({
  path,
  after: createTreeEntry({ path, id, mode }),
});
const names = (matches: ReadonlyArray<{ source: TreeEntry; target: TreeEntry; similarity: number }>) =>
  matches.map(({ source, target, similarity }) => [source.path, target.path, similarity]);
const pairs = (...list: ReadonlyArray<EntryPair>): ReadonlyArray<EntryPair> => list;

const classOf = (entry: TreeEntry): 'gitlink' | 'symlink' | 'regular' => {
  if (entry.kind === 'commit') {
    return 'gitlink';
  }
  return entry.mode === '120000' ? 'symlink' : 'regular';
};

beforeEach(() => {
  vi.mocked(entryClass).mockImplementation(classOf);
  vi.mocked(entryContent).mockReturnValue(new Uint8Array());
  vi.mocked(similarityScore).mockReturnValue(0);
});

describe('detectRenames by identical content', () => {
  it('matches identical blobs as a 100 percent rename without scoring them', () => {
    expect(names(detectRenames(pairs(deleted('a.txt', 'X'), added('b.txt', 'X')), new Map()))).toEqual([
      ['a.txt', 'b.txt', 100],
    ]);
    expect(similarityScore).not.toHaveBeenCalled();
  });

  it('matches an unmodified rename even when a mode changed', () => {
    expect(
      names(detectRenames(pairs(deleted('a.sh', 'X', '100644'), added('b.sh', 'X', '100755')), new Map())),
    ).toEqual([['a.sh', 'b.sh', 100]]);
  });

  it('prefers the source with the same file name when several are identical', () => {
    const matches = detectRenames(
      pairs(deleted('x/a.txt', 'X'), deleted('y/b.txt', 'X'), added('w/a.txt', 'X'), added('z/b.txt', 'X')),
      new Map(),
    );

    expect(names(matches)).toEqual([
      ['x/a.txt', 'w/a.txt', 100],
      ['y/b.txt', 'z/b.txt', 100],
    ]);
  });

  it('uses each source once and keeps the earlier target', () => {
    expect(names(detectRenames(pairs(deleted('a', 'X'), added('b', 'X'), added('c', 'X')), new Map()))).toEqual([
      ['a', 'b', 100],
    ]);
  });

  it('never pairs a symlink with a regular file or involves a gitlink', () => {
    const matches = detectRenames(
      pairs(
        deleted('link', 'X', '120000'),
        added('file', 'X'),
        { path: 'sub', before: createTreeEntry({ path: 'sub', kind: 'commit', mode: '160000', id: 'S' }) },
        { path: 'sub2', after: createTreeEntry({ path: 'sub2', kind: 'commit', mode: '160000', id: 'S' }) },
      ),
      new Map(),
    );

    expect(matches).toEqual([]);
  });

  it('pairs two symlinks only when they are identical', () => {
    vi.mocked(similarityScore).mockReturnValue(60000);

    expect(names(detectRenames(pairs(deleted('l1', 'X', '120000'), added('l2', 'Y', '120000')), new Map()))).toEqual(
      [],
    );
  });
});

describe('detectRenames by similarity', () => {
  it('matches regular files above 50 percent similarity and reports the percentage', () => {
    vi.mocked(similarityScore).mockReturnValue(45000);

    expect(names(detectRenames(pairs(deleted('a', 'X'), added('b', 'Y')), new Map()))).toEqual([['a', 'b', 75]]);
  });

  it('accepts exactly 50 percent and rejects anything below', () => {
    vi.mocked(similarityScore).mockReturnValueOnce(30000).mockReturnValueOnce(29999);

    expect(names(detectRenames(pairs(deleted('a', 'X'), added('b', 'Y')), new Map()))).toEqual([['a', 'b', 50]]);
    expect(names(detectRenames(pairs(deleted('a', 'X'), added('b', 'Y')), new Map()))).toEqual([]);
  });

  it('assigns the best scores first and uses each source once', () => {
    vi.mocked(similarityScore).mockImplementation((source, target) => {
      const key = `${source[0]}${target[0]}`;
      return { '11': 40000, '12': 50000, '21': 45000, '22': 0 }[key] ?? 0;
    });
    vi.mocked(entryContent).mockImplementation((entry) => Uint8Array.from([Number(entry.id.slice(1))]));

    const matches = detectRenames(
      pairs(deleted('s1', 'S1'), deleted('s2', 'S2'), added('t1', 'T1'), added('t2', 'T2')),
      new Map(),
    );

    expect(names(matches)).toEqual([
      ['s2', 't1', 83],
      ['s1', 't2', 75],
    ]);
  });

  it('breaks equal scores toward the source with the same file name', () => {
    vi.mocked(similarityScore).mockReturnValue(45000);

    expect(
      names(detectRenames(pairs(deleted('x/b.txt', 'X'), deleted('y/a.txt', 'Y'), added('n/a.txt', 'Z')), new Map())),
    ).toEqual([['y/a.txt', 'n/a.txt', 75]]);
  });

  it('breaks full ties by path order', () => {
    vi.mocked(similarityScore).mockReturnValue(45000);

    expect(names(detectRenames(pairs(deleted('s1', 'X'), deleted('s2', 'Y'), added('t1', 'Z')), new Map()))).toEqual([
      ['s1', 't1', 75],
    ]);
  });

  it('skips the similarity search when it would pass the rename limit', () => {
    const many = Array.from({ length: 1001 }, (_value, index) => index);
    const input = [
      ...many.map((index) => deleted(`d${index}`, `D${index}`)),
      ...many.map((index) => added(`a${index}`, `A${index}`)),
    ];

    expect(detectRenames(input, new Map())).toEqual([]);
    expect(similarityScore).not.toHaveBeenCalled();
  });

  it('returns nothing without both a deletion and an addition', () => {
    expect(detectRenames(pairs(deleted('a', 'X')), new Map())).toEqual([]);
    expect(detectRenames(pairs(added('a', 'X')), new Map())).toEqual([]);
    expect(
      detectRenames(
        pairs({ path: 'm', before: createTreeEntry({ id: '1' }), after: createTreeEntry({ id: '2' }) }),
        new Map(),
      ),
    ).toEqual([]);
  });
});
