import type { CommitResult, CommitStep } from '#review-capture/application/capture/capture.model.ts';
import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import { withdrawUnachievable } from '#review-capture/application/capture/withdraw-unachievable/withdraw-unachievable.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { planUnachievable } from '#review-capture/domain/reduction/plan-unachievable/plan-unachievable.ts';

vi.mock('#review-capture/application/capture/commit-capture/commit-capture.ts');
vi.mock('#review-capture/domain/reduction/plan-unachievable/plan-unachievable.ts');

const ports = { store: { read: vi.fn(), replace: vi.fn() } };
const request = {
  lineage: 'review-0123456789abcdef',
  phaseRevision: 'sha256:phase',
  lens: 'reliability' as const,
  order: 1,
  subjectHash: 'sha256:slot',
};
const fresh = createCaptureRecord();
const update = { status: 'reviewing' as const, capture: fresh.capture };
const committed = createCaptureRecord({ revision: 'sha256:next' });

const seeing = (result: CommitResult): void => {
  vi.mocked(commitCapture).mockImplementation(async (_store, _lineage, step) => {
    step(fresh);
    return result;
  });
};

const stepOfFirstCall = (): CommitStep => {
  const [, , step] = vi.mocked(commitCapture).mock.calls[0] ?? [];
  if (step === undefined) {
    throw new Error('commitCapture was not called');
  }
  return step;
};

describe('withdrawUnachievable', () => {
  beforeEach(() => {
    vi.mocked(commitCapture).mockResolvedValue({ kind: 'committed', record: committed });
  });

  it('commits the planned removal and reports it as removed', async () => {
    vi.mocked(planUnachievable).mockReturnValue({ kind: 'write', update });

    await expect(withdrawUnachievable(ports, request)).resolves.toEqual({
      kind: 'withdrawn',
      removed: true,
      record: committed,
    });
    expect(commitCapture).toHaveBeenCalledWith(ports.store, request.lineage, expect.any(Function));
    const step = stepOfFirstCall();

    expect(step(fresh)).toEqual({ kind: 'next', update });
    expect(planUnachievable).toHaveBeenLastCalledWith({ record: fresh, request, intent: { kind: 'withdraw' } });
  });

  it('writes nothing and reports that no declaration was removed', async () => {
    vi.mocked(planUnachievable).mockReturnValue({ kind: 'unchanged' });
    seeing({ kind: 'refused', reason: 'capture_conflict' });

    await expect(withdrawUnachievable(ports, request)).resolves.toEqual({ kind: 'withdrawn', removed: false });
  });

  it('keeps the typed refusal of the plan', async () => {
    vi.mocked(planUnachievable).mockReturnValue({ kind: 'refused', reason: 'slot_unavailable' });
    seeing({ kind: 'refused', reason: 'capture_conflict' });

    await expect(withdrawUnachievable(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'slot_unavailable',
    });
  });

  it.each(['record_missing', 'capture_conflict'] as const)('reports %s from the commit', async (reason) => {
    vi.mocked(planUnachievable).mockReturnValue({ kind: 'write', update });
    seeing({ kind: 'refused', reason });

    await expect(withdrawUnachievable(ports, request)).resolves.toEqual({ kind: 'refused', reason });
  });

  it('reports a missing record that no step ever saw', async () => {
    vi.mocked(commitCapture).mockResolvedValue({ kind: 'refused', reason: 'record_missing' });

    await expect(withdrawUnachievable(ports, request)).resolves.toEqual({ kind: 'refused', reason: 'record_missing' });
  });
});
