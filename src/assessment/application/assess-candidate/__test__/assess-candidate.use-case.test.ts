import type { AssessPorts } from '#assessment/application/assess-candidate/assess-candidate.model.ts';
import { assessCandidate } from '#assessment/application/assess-candidate/assess-candidate.use-case.ts';
import { judgeAcknowledgedBoundary } from '#assessment/application/judge-acknowledged-boundary/judge-acknowledged-boundary.ts';
import type { CandidateSource } from '#assessment/application/ports/candidate-source.port.ts';
import { readCandidateChanges } from '#assessment/application/read-candidate-changes/read-candidate-changes.ts';
import { createCandidateChange } from '#testing/mocks/candidate-change.mock.ts';

vi.mock('#assessment/application/judge-acknowledged-boundary/judge-acknowledged-boundary.ts');
vi.mock('#assessment/application/read-candidate-changes/read-candidate-changes.ts');

const resolved = {
  kind: 'resolved',
  candidate: {
    kind: 'current-changes',
    baseTree: 'base',
    candidateTree: 'cand',
    identity: 'id-1',
    pathsDigest: 'sha256:p1',
  },
} as const;

const rangeResolved = {
  kind: 'resolved',
  candidate: {
    kind: 'base-diff',
    baseRef: 'main',
    baseTree: 'b',
    candidateTree: 'c',
    identity: 'id-2',
    pathsDigest: 'p2',
  },
} as const;

const setUp = (consumed = false) => {
  const ports = {
    candidates: { resolve: vi.fn<CandidateSource['resolve']>(async () => resolved) },
    consumption: { isConsumed: vi.fn(async () => consumed) },
    history: { ancestorTrees: vi.fn(), isRangeConsumed: vi.fn() },
    objects: { readTree: vi.fn(), readBlob: vi.fn() },
  } satisfies AssessPorts;
  return ports;
};
const withChanges = (...changes: Array<ReturnType<typeof createCandidateChange>>) =>
  vi.mocked(readCandidateChanges).mockResolvedValue(changes);

describe('assessCandidate', () => {
  it('assesses a medium change as not due and counts paths and lines', async () => {
    withChanges(createCandidateChange({ path: 'src/a.ts', oldText: 'a\n', newText: 'b\nc\n' }));
    const ports = setUp();

    const result = await assessCandidate(ports, {});

    expect(result).toMatchObject({
      outcome: 'assessed',
      assessment: { risk: 'medium', changedPaths: 1, changedLines: 3 },
    });
    expect(readCandidateChanges).toHaveBeenCalledWith(ports.objects, 'base', 'cand');
    expect(result).toMatchObject({
      wire: {
        review_due: false,
        review_due_reason: 'under_budget',
        candidate: { kind: 'current-changes', consumed: false },
      },
    });
  });

  it('is due for high risk with the preflight transition carrying the agent', async () => {
    withChanges(createCandidateChange({ path: 'src/auth/login.ts', newText: 'x\n' }));

    const result = await assessCandidate(setUp(), { agent: 'claude-code' });

    expect(result).toMatchObject({
      assessment: { risk: 'high', reviewDue: true, reviewDueReason: 'high_risk' },
      wire: { next_transition: { operation: 'review.status' } },
    });
  });

  it('reports a consumed candidate as already_reviewed even when it is high risk', async () => {
    withChanges(createCandidateChange({ path: 'src/auth/login.ts', newText: 'x\n' }));

    const result = await assessCandidate(setUp(true), {});

    expect(result).toMatchObject({
      assessment: {
        risk: 'high',
        reviewDue: false,
        reviewDueReason: 'already_reviewed',
        candidate: { consumed: true },
      },
    });
  });

  it('raises a medium candidate to high with a valid escalation and records it', async () => {
    withChanges(createCandidateChange({ path: 'src/a.ts', newText: 'x\n' }));

    const result = await assessCandidate(setUp(), { escalateItem: 3, escalateReason: 'changes a public flag' });

    expect(result).toMatchObject({
      assessment: { risk: 'high', reviewDue: true, escalation: { reason: 'changes a public flag' } },
      wire: { escalation: { item: 3, id: 'consumed_contract' } },
    });
  });

  it('echoes the base ref of a base-diff candidate into the candidate and the transition', async () => {
    withChanges(createCandidateChange({ path: 'src/auth/login.ts', newText: 'x\n' }));
    const ports = setUp();
    ports.candidates.resolve.mockResolvedValue(rangeResolved);

    const result = await assessCandidate(ports, { baseRef: 'main', committedOnly: true });

    expect(ports.candidates.resolve).toHaveBeenCalledWith({ baseRef: 'main', committedOnly: true });
    expect(result).toMatchObject({
      wire: {
        candidate: { kind: 'base-diff', base_ref: 'main' },
        next_transition: { command: expect.stringContaining('--base-ref=main') },
      },
    });
  });
});

describe('assessCandidate: acknowledged boundary', () => {
  const highRisk = () => withChanges(createCandidateChange({ path: 'src/auth/login.ts', newText: 'x\n' }));

  it('folds a passive delta into already_reviewed and keeps the candidate exact', async () => {
    highRisk();
    vi.mocked(judgeAcknowledgedBoundary).mockResolvedValue('passive_delta');
    const ports = setUp();
    ports.candidates.resolve.mockResolvedValue(rangeResolved);

    const result = await assessCandidate(ports, { baseRef: 'main', committedOnly: true });

    expect(judgeAcknowledgedBoundary).toHaveBeenCalledWith(ports, {
      candidate: rangeResolved.candidate,
      committedOnly: true,
    });
    expect(result).toMatchObject({
      assessment: { reviewDue: false, reviewDueReason: 'already_reviewed', candidate: { consumed: false } },
      suppression: 'passive_delta',
    });
  });

  it('reports a boundary that reaches HEAD without folding it into already_reviewed', async () => {
    highRisk();
    vi.mocked(judgeAcknowledgedBoundary).mockResolvedValue('boundary_reaches_head');

    await expect(assessCandidate(setUp(), {})).resolves.toMatchObject({
      assessment: { reviewDue: true, reviewDueReason: 'high_risk' },
      suppression: 'boundary_reaches_head',
    });
  });

  it('does not judge the boundary of an exactly consumed candidate nor report a suppression without one', async () => {
    highRisk();
    vi.mocked(judgeAcknowledgedBoundary).mockResolvedValue(undefined);

    await assessCandidate(setUp(true), {});
    const result = await assessCandidate(setUp(), {});

    expect(judgeAcknowledgedBoundary).toHaveBeenCalledTimes(1);
    expect(judgeAcknowledgedBoundary).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ committedOnly: false }),
    );
    expect(result).not.toHaveProperty('suppression');
  });
});

describe('assessCandidate refusals', () => {
  it('refuses an invalid escalation before touching the repository', async () => {
    const ports = setUp();

    await expect(assessCandidate(ports, { escalateItem: 9, escalateReason: 'x' })).resolves.toEqual({
      outcome: 'refused',
      reason: 'escalation_item_invalid',
    });
    expect(ports.candidates.resolve).not.toHaveBeenCalled();
  });

  it('passes a candidate refusal through and refuses an empty candidate', async () => {
    const ports = setUp();
    ports.candidates.resolve.mockResolvedValueOnce({ kind: 'refused', reason: 'base_ref_unresolvable' });
    vi.mocked(readCandidateChanges).mockResolvedValue([]);

    await expect(assessCandidate(ports, { baseRef: 'nope' })).resolves.toEqual({
      outcome: 'refused',
      reason: 'base_ref_unresolvable',
    });
    await expect(assessCandidate(setUp(), {})).resolves.toEqual({ outcome: 'refused', reason: 'no_pending_changes' });
  });
});
