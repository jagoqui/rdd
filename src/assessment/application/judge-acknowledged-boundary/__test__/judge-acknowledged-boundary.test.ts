import { classifyChanges } from '#assessment/application/assess-candidate/classify-changes/classify-changes.ts';
import { findAcknowledgedBoundary } from '#assessment/application/find-acknowledged-boundary/find-acknowledged-boundary.ts';
import { judgeAcknowledgedBoundary } from '#assessment/application/judge-acknowledged-boundary/judge-acknowledged-boundary.ts';
import type { BoundaryHistory } from '#assessment/application/ports/boundary-history.port.ts';
import type { ResolvedCandidate } from '#assessment/application/ports/candidate-source.port.ts';
import type { TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import { readCandidateChanges } from '#assessment/application/read-candidate-changes/read-candidate-changes.ts';
import { createCandidateChange } from '#testing/mocks/candidate-change.mock.ts';

vi.mock('#assessment/application/assess-candidate/classify-changes/classify-changes.ts');
vi.mock('#assessment/application/find-acknowledged-boundary/find-acknowledged-boundary.ts');
vi.mock('#assessment/application/read-candidate-changes/read-candidate-changes.ts');

const candidate: ResolvedCandidate = {
  kind: 'base-diff',
  baseRef: 'main',
  baseTree: 'base',
  candidateTree: 'head',
  identity: 'id',
  pathsDigest: 'digest',
};

const setUp = () => {
  const objects: TreeObjectReader = { readTree: vi.fn(), readBlob: vi.fn() };
  const history = {
    ancestorTrees: vi.fn<BoundaryHistory['ancestorTrees']>(async () => ['mid', 'base']),
    isRangeConsumed: vi.fn(),
  } satisfies BoundaryHistory;
  vi.mocked(findAcknowledgedBoundary).mockResolvedValue('mid');
  return { ports: { objects, history }, objects, history };
};

describe('judgeAcknowledgedBoundary', () => {
  it('reports that the boundary reaches HEAD when nothing changed since it', async () => {
    const { ports, objects } = setUp();
    vi.mocked(readCandidateChanges).mockResolvedValue([]);

    await expect(judgeAcknowledgedBoundary(ports, { candidate, committedOnly: true })).resolves.toBe(
      'boundary_reaches_head',
    );
    expect(findAcknowledgedBoundary).toHaveBeenCalledWith(ports, 'base', ['mid', 'base']);
    expect(readCandidateChanges).toHaveBeenCalledWith(objects, 'mid', 'head');
    expect(classifyChanges).not.toHaveBeenCalled();
  });

  it('reports a passive delta after the boundary', async () => {
    const { ports, history } = setUp();
    const changes = [createCandidateChange({ path: 'docs/a.md' })];
    vi.mocked(readCandidateChanges).mockResolvedValue(changes);
    vi.mocked(classifyChanges).mockResolvedValue({ risk: 'passive', reasons: [] });

    await expect(judgeAcknowledgedBoundary(ports, { candidate, committedOnly: true })).resolves.toBe('passive_delta');
    expect(history.ancestorTrees).toHaveBeenCalledWith(64);
    expect(classifyChanges).toHaveBeenCalledWith(changes);
  });

  it.each(['medium', 'high'] as const)('keeps the offer for a %s delta after the boundary', async (risk) => {
    const { ports } = setUp();
    vi.mocked(readCandidateChanges).mockResolvedValue([createCandidateChange({ path: 'src/a.ts' })]);
    vi.mocked(classifyChanges).mockResolvedValue({ risk, reasons: [] });

    await expect(judgeAcknowledgedBoundary(ports, { candidate, committedOnly: true })).resolves.toBeUndefined();
  });

  it('keeps the offer when no boundary was acknowledged', async () => {
    const { ports } = setUp();
    vi.mocked(findAcknowledgedBoundary).mockResolvedValue(undefined);

    await expect(judgeAcknowledgedBoundary(ports, { candidate, committedOnly: true })).resolves.toBeUndefined();
    expect(readCandidateChanges).not.toHaveBeenCalled();
  });

  it('does not look at the history of a current-changes candidate', async () => {
    const { ports, history } = setUp();

    await expect(
      judgeAcknowledgedBoundary(ports, { candidate: { ...candidate, kind: 'current-changes' }, committedOnly: true }),
    ).resolves.toBeUndefined();
    expect(history.ancestorTrees).not.toHaveBeenCalled();
  });

  it('does not look at the history of a range that is not committed-only', async () => {
    const { ports, history } = setUp();

    await expect(judgeAcknowledgedBoundary(ports, { candidate, committedOnly: false })).resolves.toBeUndefined();
    expect(history.ancestorTrees).not.toHaveBeenCalled();
  });

  it('fails open when the history or a fact cannot be read', async () => {
    const { ports, history } = setUp();
    history.ancestorTrees.mockRejectedValue(new Error('shallow clone'));

    await expect(judgeAcknowledgedBoundary(ports, { candidate, committedOnly: true })).resolves.toBeUndefined();
  });
});
