import type { AdmittedRoleValue } from '#review-capture/domain/admission/admission.model.ts';
import type { RecordCapture } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { reduceLensPhase } from '#review-capture/domain/reduction/reduce-lens-phase/reduce-lens-phase.ts';
import { settleLensPhase } from '#review-capture/domain/reduction/settle-lens-phase/settle-lens-phase.ts';
import { readAdmittedVerdicts } from '#review-capture/domain/refuter/read-admitted-verdicts/read-admitted-verdicts.ts';
import { readAdmittedFindings } from '#review-capture/domain/review-finding/read-admitted-findings/read-admitted-findings.ts';

vi.mock('#review-capture/domain/refuter/read-admitted-verdicts/read-admitted-verdicts.ts');
vi.mock('#review-capture/domain/reduction/reduce-lens-phase/reduce-lens-phase.ts');
vi.mock('#review-capture/domain/review-finding/read-admitted-findings/read-admitted-findings.ts');

const role = (overrides: Partial<AdmittedRoleValue> = {}): AdmittedRoleValue => ({
  role: 'lens',
  lens: 'risk',
  order: 0,
  subjectHash: 's',
  artifactDigest: 'a',
  resultHash: 'r',
  value: { v: 1 },
  ...overrides,
});
const captureOf = (...admittedRoles: ReadonlyArray<AdmittedRoleValue>): RecordCapture => ({
  phaseEpoch: 3,
  admittedRoles,
  fixFindingIds: [],
  validatorAttempts: [],
  unachievable: [],
});
const finding = { id: 'F', severity: 'blocker' as const, location: { path: 'a.ts' }, claim: 'c' };

describe('settleLensPhase', () => {
  beforeEach(() => {
    vi.mocked(readAdmittedFindings).mockReturnValue([finding]);
    vi.mocked(readAdmittedVerdicts).mockReturnValue([]);
    vi.mocked(reduceLensPhase).mockReturnValue({ kind: 'approved' });
  });

  const settle = (capture: RecordCapture) =>
    settleLensPhase({ lenses: ['risk', 'reliability'], capture, acknowledgementToken: 'TOKEN' });

  it('stays reviewing while a selected lens slot is still open', () => {
    const capture = captureOf(role());

    expect(settle(capture)).toEqual({ status: 'reviewing', capture });
    expect(reduceLensPhase).not.toHaveBeenCalled();
  });

  it('approves with the acknowledgement token once every lens is admitted and clean', () => {
    const capture = captureOf(role(), role({ lens: 'reliability', order: 1 }));

    expect(settle(capture)).toEqual({ status: 'approved', capture, acknowledgementToken: 'TOKEN' });
    expect(reduceLensPhase).toHaveBeenCalledWith({ findings: [finding, finding], verdicts: undefined });
  });

  it('escalates when an admitted lens result can no longer be read', () => {
    vi.mocked(readAdmittedFindings).mockReturnValue(undefined);
    const capture = captureOf(role(), role({ lens: 'reliability', order: 1 }));

    expect(settle(capture)).toEqual({ status: 'escalated', capture });
    expect(reduceLensPhase).not.toHaveBeenCalled();
  });

  it('escalates on an inconclusive finding', () => {
    vi.mocked(reduceLensPhase).mockReturnValue({ kind: 'escalated', reason: 'inconclusive_finding' });
    const capture = captureOf(role(), role({ lens: 'reliability', order: 1 }));

    expect(settle(capture)).toMatchObject({ status: 'escalated' });
  });

  it('keeps reviewing while the refuter batch is pending', () => {
    vi.mocked(reduceLensPhase).mockReturnValue({ kind: 'refuter_required', claims: [finding] });
    const capture = captureOf(role(), role({ lens: 'reliability', order: 1 }));

    expect(settle(capture)).toEqual({ status: 'reviewing', capture });
  });

  it('opens the correction with the fix set and a new phase epoch', () => {
    vi.mocked(reduceLensPhase).mockReturnValue({ kind: 'correction_required', fixFindingIds: ['F'] });
    const capture = captureOf(role(), role({ lens: 'reliability', order: 1 }));

    expect(settle(capture)).toEqual({
      status: 'correction_required',
      capture: { ...capture, phaseEpoch: 4, fixFindingIds: ['F'] },
    });
  });

  it('feeds the admitted refuter verdicts to the reduction', () => {
    const verdicts = [{ findingId: 'F', outcome: 'refuted' as const, proofRefs: [] }];
    vi.mocked(readAdmittedVerdicts).mockReturnValue(verdicts);
    const capture = captureOf(role(), role({ lens: 'reliability', order: 1 }), role({ role: 'refuter', order: 0 }));

    settle(capture);

    expect(reduceLensPhase).toHaveBeenCalledWith({ findings: [finding, finding], verdicts });
  });
});
