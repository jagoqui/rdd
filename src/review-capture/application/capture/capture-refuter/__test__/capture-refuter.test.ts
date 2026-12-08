import type { CommitStep } from '#review-capture/application/capture/capture.model.ts';
import {
  finding,
  lensRole,
  ports,
  primeHappyPath,
  refuterRequest,
  refuterRole,
  request,
  reviewer,
  reviewingRecord,
} from '#review-capture/application/capture/capture-refuter/__test__/capture-refuter.fixture.ts';
import { captureRefuter } from '#review-capture/application/capture/capture-refuter/capture-refuter.ts';
import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import { prepareRefuterPrompt } from '#review-capture/application/capture/prepare-refuter-prompt/prepare-refuter-prompt.ts';
import { selectRefuterClaims } from '#review-capture/domain/finding-outcome/select-refuter-claims/select-refuter-claims.ts';
import { settleLensPhase } from '#review-capture/domain/reduction/settle-lens-phase/settle-lens-phase.ts';
import { admitRefuterResult } from '#review-capture/domain/refuter/admit-refuter-result/admit-refuter-result.ts';
import { buildRefuterRequest } from '#review-capture/domain/refuter/build-refuter-request/build-refuter-request.ts';
import { readAdmittedFindings } from '#review-capture/domain/review-finding/read-admitted-findings/read-admitted-findings.ts';

vi.mock('#review-capture/application/capture/commit-capture/commit-capture.ts');
vi.mock('#review-capture/application/capture/prepare-refuter-prompt/prepare-refuter-prompt.ts');
vi.mock('#review-capture/domain/finding-outcome/select-refuter-claims/select-refuter-claims.ts');
vi.mock('#review-capture/domain/reduction/settle-lens-phase/settle-lens-phase.ts');
vi.mock('#review-capture/domain/refuter/admit-refuter-result/admit-refuter-result.ts');
vi.mock('#review-capture/domain/refuter/build-refuter-request/build-refuter-request.ts');
vi.mock('#review-capture/domain/review-finding/read-admitted-findings/read-admitted-findings.ts');

describe('captureRefuter', () => {
  beforeEach(primeHappyPath);

  it('builds the claims request, runs the refuter, admits the verdicts and commits them', async () => {
    const record = reviewingRecord();

    const outcome = await captureRefuter(ports, request);

    expect(outcome).toMatchObject({ kind: 'captured' });
    expect(readAdmittedFindings).toHaveBeenCalledWith({ lens: 'risk' }, 'risk');
    expect(readAdmittedFindings).toHaveBeenCalledWith({ lens: 'reliability' }, 'reliability');
    expect(selectRefuterClaims).toHaveBeenCalledWith([finding, finding]);
    expect(buildRefuterRequest).toHaveBeenCalledWith({
      binding: { lineage: request.lineage, revision: request.phaseRevision, targetIdentity: record.target.identity },
      claims: [{ id: 'R1-001', proof: 'src/a.ts:3', claim: 'the value is stale' }],
    });
    expect(prepareRefuterPrompt).toHaveBeenCalledWith(ports, record, refuterRequest);
    expect(ports.runner.run).toHaveBeenCalledWith({ reviewer, role: 'refuter', prompt: 'PROMPT' });
    expect(admitRefuterResult).toHaveBeenCalledWith({ raw: 'RAW', request: refuterRequest });
  });

  it('points a claim without a line at its path', async () => {
    vi.mocked(selectRefuterClaims).mockReturnValue([{ ...finding, location: { path: 'src/a.ts' } }]);

    await captureRefuter(ports, request);

    expect(buildRefuterRequest).toHaveBeenCalledWith(
      expect.objectContaining({ claims: [{ id: 'R1-001', proof: 'src/a.ts', claim: 'the value is stale' }] }),
    );
  });

  it('skips a lens role that carries no lens and a lens result that cannot be read', async () => {
    const { lens: _lens, ...orphan } = lensRole('risk');
    ports.store.read.mockResolvedValue(
      reviewingRecord({
        capture: { ...reviewingRecord().capture, admittedRoles: [orphan, lensRole('risk'), lensRole('reliability')] },
      }),
    );
    vi.mocked(readAdmittedFindings).mockReturnValueOnce(undefined);

    await captureRefuter(ports, request);

    expect(readAdmittedFindings).toHaveBeenCalledTimes(2);
    expect(selectRefuterClaims).toHaveBeenCalledWith([finding]);
  });
});

describe('captureRefuter commit step', () => {
  const stepOf = async (): Promise<CommitStep> => {
    await captureRefuter(ports, request);
    const [, lineage, step] = vi.mocked(commitCapture).mock.calls[0] ?? [];
    if (step === undefined || lineage !== request.lineage) {
      throw new Error('commitCapture was not called for the lineage');
    }
    return step;
  };

  beforeEach(primeHappyPath);

  it.each([
    ['correction_required', { status: 'correction_required' as const }],
    ['approved', { status: 'approved' as const, acknowledgementToken: 'TOKEN' }],
    ['escalated', { status: 'escalated' as const }],
  ])('appends the refuter role and settles the phase as %s', async (_name, settled) => {
    const step = await stepOf();
    const fresh = reviewingRecord();
    const update = { ...settled, capture: fresh.capture };
    vi.mocked(settleLensPhase).mockReturnValue(update);

    expect(step(fresh)).toEqual({ kind: 'next', update });
    expect(settleLensPhase).toHaveBeenCalledWith({
      lenses: fresh.lenses,
      capture: { ...fresh.capture, admittedRoles: [...fresh.capture.admittedRoles, refuterRole] },
      acknowledgementToken: 'TOKEN',
    });
  });

  it.each([
    ['capture_binding_mismatch', reviewingRecord({ phaseRevision: 'sha256:moved' })],
    ['capture_binding_mismatch', reviewingRecord({ status: 'escalated' })],
    [
      'slot_unavailable',
      reviewingRecord({
        capture: {
          ...reviewingRecord().capture,
          admittedRoles: [...reviewingRecord().capture.admittedRoles, refuterRole],
        },
      }),
    ],
  ])('refuses %s when the fresh record moved on', async (reason, fresh) => {
    const step = await stepOf();

    expect(step(fresh)).toEqual({ kind: 'refused', reason });
    expect(settleLensPhase).not.toHaveBeenCalled();
  });
});
