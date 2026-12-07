import { findAcknowledgedBoundary } from '#assessment/application/find-acknowledged-boundary/find-acknowledged-boundary.ts';
import type { BoundaryHistory } from '#assessment/application/ports/boundary-history.port.ts';
import type { TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import { listChangedEntries } from '#assessment/application/read-candidate-changes/list-changed-entries/list-changed-entries.ts';

vi.mock('#assessment/application/read-candidate-changes/list-changed-entries/list-changed-entries.ts');

const setUp = (...consumedRanges: ReadonlyArray<string>) => {
  const consumed = new Set(consumedRanges);
  const objects: TreeObjectReader = { readTree: vi.fn(), readBlob: vi.fn() };
  const history = {
    ancestorTrees: vi.fn(),
    isRangeConsumed: vi.fn<BoundaryHistory['isRangeConsumed']>(async ({ baseTree, candidateTree }) =>
      consumed.has(`${baseTree}>${candidateTree}`),
    ),
  } satisfies BoundaryHistory;
  vi.mocked(listChangedEntries).mockImplementation(async (_reader, base, candidate) => [
    { path: `${base}>${candidate}`, oldEntry: undefined, newEntry: undefined },
  ]);
  return { ports: { objects, history }, history, objects };
};

describe('findAcknowledgedBoundary', () => {
  it('finds no boundary when no range was acknowledged', async () => {
    const { ports } = setUp();

    await expect(findAcknowledgedBoundary(ports, 'A', ['C', 'B', 'A'])).resolves.toBeUndefined();
  });

  it('advances to the newest tree reached by a chain of acknowledged ranges', async () => {
    const { ports, history } = setUp('A>B', 'B>C');

    await expect(findAcknowledgedBoundary(ports, 'A', ['D', 'C', 'B', 'A', 'Z'])).resolves.toBe('C');
    expect(history.isRangeConsumed).toHaveBeenCalledWith({ baseTree: 'A', candidateTree: 'B', paths: ['A>B'] });
    expect(listChangedEntries).toHaveBeenCalledWith(ports.objects, 'B', 'C', '');
  });

  it('advances over an acknowledged range from the original base that skips intermediate trees', async () => {
    const { ports } = setUp('A>C');

    await expect(findAcknowledgedBoundary(ports, 'A', ['C', 'B', 'A'])).resolves.toBe('C');
  });

  it('advances from any reached tree, not only from the latest one', async () => {
    const { ports } = setUp('A>B', 'B>D');

    await expect(findAcknowledgedBoundary(ports, 'A', ['D', 'C', 'B', 'A'])).resolves.toBe('D');
  });

  it('starts from the base tree when it is older than the window', async () => {
    const { ports } = setUp('A>B');

    await expect(findAcknowledgedBoundary(ports, 'A', ['C', 'B'])).resolves.toBe('B');
  });

  it('skips a commit that kept the latest reached tree', async () => {
    const { ports, history } = setUp('A>B');

    await expect(findAcknowledgedBoundary(ports, 'A', ['B', 'B', 'A'])).resolves.toBe('B');
    expect(history.isRangeConsumed).toHaveBeenCalledTimes(1);
  });

  it('never asks about a range from a tree to itself', async () => {
    const { ports, history } = setUp('A>B', 'B>C', 'A>B');

    await expect(findAcknowledgedBoundary(ports, 'A', ['B', 'C', 'B', 'A'])).resolves.toBe('B');
    expect(history.isRangeConsumed).not.toHaveBeenCalledWith(
      expect.objectContaining({ baseTree: 'B', candidateTree: 'B' }),
    );
  });

  it('finds no boundary without ancestors', async () => {
    const { ports, history } = setUp();

    await expect(findAcknowledgedBoundary(ports, 'A', [])).resolves.toBeUndefined();
    expect(history.isRangeConsumed).not.toHaveBeenCalled();
  });
});
