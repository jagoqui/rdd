import { admitLensResult } from '#review-capture/application/admit-lens/admit-lens-result/admit-lens-result.ts';
import type { CommitStep } from '#review-capture/application/capture/capture.model.ts';
import { captureLens } from '#review-capture/application/capture/capture-lens/capture-lens.ts';
import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import { prepareLensPrompt } from '#review-capture/application/capture/prepare-lens-prompt/prepare-lens-prompt.ts';
import type { AdmittedRoleValue } from '#review-capture/domain/admission/admission.model.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { settleLensPhase } from '#review-capture/domain/reduction/settle-lens-phase/settle-lens-phase.ts';
import { checkLensSlot } from '#review-capture/domain/role-binding/check-lens-slot/check-lens-slot.ts';

vi.mock('#review-capture/application/admit-lens/admit-lens-result/admit-lens-result.ts');
vi.mock('#review-capture/application/capture/commit-capture/commit-capture.ts');
vi.mock('#review-capture/application/capture/prepare-lens-prompt/prepare-lens-prompt.ts');
vi.mock('#review-capture/domain/reduction/settle-lens-phase/settle-lens-phase.ts');
vi.mock('#review-capture/domain/role-binding/check-lens-slot/check-lens-slot.ts');

const reviewer = {
  baseUrl: 'https://llm.example/v1',
  temperature: 0,
  roles: { lens: { model: 'm' }, refuter: { model: 'm' }, validator: { model: 'm' } },
};
const request = {
  lineage: 'review-0123456789abcdef',
  phaseRevision: 'sha256:phase',
  lens: 'risk' as const,
  order: 0,
  subjectHash: 'sha256:slot',
};
const role: AdmittedRoleValue = {
  role: 'lens',
  lens: 'risk',
  order: 0,
  subjectHash: 'sha256:slot',
  artifactDigest: 'a',
  resultHash: 'r',
  value: {},
};
const changedLines = { addedLines: vi.fn(), lineCount: vi.fn(), isDegraded: vi.fn() };

const ports = {
  store: { read: vi.fn(), replace: vi.fn() },
  runner: { run: vi.fn() },
  contexts: { read: vi.fn() },
  changedLines: { read: vi.fn() },
  tokens: { next: vi.fn(() => 'TOKEN') },
  schemas: { lens: 'L', refuter: 'R', validator: 'V' },
  limits: { promptBudgetBytes: 10, diffCapBytes: 20 },
};

const primeHappyPath = (): void => {
  ports.store.read.mockResolvedValue(createCaptureRecord({ reviewer }));
  ports.runner.run.mockResolvedValue({ kind: 'completed', content: 'RAW' });
  ports.changedLines.read.mockResolvedValue(changedLines);
  vi.mocked(checkLensSlot).mockReturnValue('open');
  vi.mocked(prepareLensPrompt).mockResolvedValue({ kind: 'ready', prompt: 'PROMPT', manifestPaths: ['a.ts'] });
  vi.mocked(admitLensResult).mockReturnValue({ kind: 'admitted', role });
  vi.mocked(commitCapture).mockResolvedValue({ kind: 'committed', record: createCaptureRecord() });
};

describe('captureLens', () => {
  beforeEach(primeHappyPath);

  it('runs the lens, admits the result and commits it', async () => {
    const outcome = await captureLens(ports, request);

    expect(outcome).toMatchObject({ kind: 'captured' });
    expect(ports.runner.run).toHaveBeenCalledWith({ reviewer, role: 'lens', prompt: 'PROMPT' });
    expect(admitLensResult).toHaveBeenCalledWith({
      raw: 'RAW',
      binding: {
        lineage: request.lineage,
        revision: request.phaseRevision,
        subjectHash: request.subjectHash,
        role: 'lens',
        lens: 'risk',
        order: 0,
      },
      manifestPaths: ['a.ts'],
      changedLines,
    });
  });
});

describe('captureLens refusals', () => {
  beforeEach(primeHappyPath);

  it('refuses a missing record', async () => {
    ports.store.read.mockResolvedValue(undefined);

    await expect(captureLens(ports, request)).resolves.toEqual({ kind: 'refused', reason: 'record_missing' });
  });

  it.each(['capture_binding_mismatch', 'slot_unavailable'] as const)('refuses a slot that is %s', async (reason) => {
    vi.mocked(checkLensSlot).mockReturnValue(reason);

    await expect(captureLens(ports, request)).resolves.toEqual({ kind: 'refused', reason });
    expect(ports.runner.run).not.toHaveBeenCalled();
  });

  it('refuses a record that froze no reviewer backend', async () => {
    ports.store.read.mockResolvedValue(createCaptureRecord());

    await expect(captureLens(ports, request)).resolves.toEqual({ kind: 'refused', reason: 'reviewer_unavailable' });
  });

  it('refuses when the prompt cannot be built and never calls the backend', async () => {
    vi.mocked(prepareLensPrompt).mockResolvedValue({ kind: 'refused', reason: 'lens_context_budget_exceeded' });

    await expect(captureLens(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'lens_context_budget_exceeded',
    });
    expect(ports.runner.run).not.toHaveBeenCalled();
  });

  it('reports an unavailable backend without touching the record', async () => {
    ports.runner.run.mockResolvedValue({ kind: 'failed', reason: 'timeout' });

    await expect(captureLens(ports, request)).resolves.toEqual({ kind: 'unavailable', reason: 'timeout' });
    expect(commitCapture).not.toHaveBeenCalled();
  });

  it('hands a rejected admission back and leaves the slot open', async () => {
    const rejection = {
      kind: 'rejected' as const,
      reason: 'coverage' as const,
      detail: 'missing_frozen_manifest_paths:1',
    };
    vi.mocked(admitLensResult).mockReturnValue(rejection);

    await expect(captureLens(ports, request)).resolves.toEqual({ kind: 'rejected', rejection });
    expect(commitCapture).not.toHaveBeenCalled();
  });

  it('passes a refused commit through', async () => {
    vi.mocked(commitCapture).mockResolvedValue({ kind: 'refused', reason: 'capture_conflict' });

    await expect(captureLens(ports, request)).resolves.toEqual({ kind: 'refused', reason: 'capture_conflict' });
  });
});

describe('captureLens commit step', () => {
  const stepOf = async (): Promise<CommitStep> => {
    await captureLens(ports, request);
    const [, , step] = vi.mocked(commitCapture).mock.calls[0] ?? [];
    if (step === undefined) {
      throw new Error('commitCapture was not called');
    }
    return step;
  };

  beforeEach(() => {
    ports.store.read.mockResolvedValue(createCaptureRecord({ reviewer }));
    ports.runner.run.mockResolvedValue({ kind: 'completed', content: 'RAW' });
    ports.changedLines.read.mockResolvedValue(changedLines);
    vi.mocked(checkLensSlot).mockReturnValue('open');
    vi.mocked(prepareLensPrompt).mockResolvedValue({ kind: 'ready', prompt: 'PROMPT', manifestPaths: ['a.ts'] });
    vi.mocked(admitLensResult).mockReturnValue({ kind: 'admitted', role });
    vi.mocked(commitCapture).mockResolvedValue({ kind: 'committed', record: createCaptureRecord() });
    vi.mocked(settleLensPhase).mockReturnValue({ status: 'reviewing', capture: createCaptureRecord().capture });
  });

  it('appends the admitted role to the fresh record and settles the phase with the token', async () => {
    const step = await stepOf();
    const fresh = createCaptureRecord({ lenses: ['risk', 'reliability'] });

    expect(step(fresh)).toEqual({
      kind: 'next',
      update: { status: 'reviewing', capture: fresh.capture },
    });
    expect(settleLensPhase).toHaveBeenCalledWith({
      lenses: ['risk', 'reliability'],
      capture: { ...fresh.capture, admittedRoles: [role] },
      acknowledgementToken: 'TOKEN',
    });
  });

  it('refuses when the fresh record no longer has the slot open', async () => {
    const step = await stepOf();
    vi.mocked(checkLensSlot).mockReturnValue('slot_unavailable');

    expect(step(createCaptureRecord())).toEqual({ kind: 'refused', reason: 'slot_unavailable' });
  });
});
