import {
  createAssessment,
  createReviewStartPortsMock,
} from '#review-start/application/__test__/review-start-ports.harness.ts';
import { prepareCandidate } from '#review-start/application/prepare-candidate/prepare-candidate.ts';
import { selectLenses } from '#review-start/domain/lens-selection/select-lenses/select-lenses.ts';
import { formatTargetEvidence } from '#review-start/domain/target-evidence/format-target-evidence/format-target-evidence.ts';

vi.mock('#review-start/domain/lens-selection/select-lenses/select-lenses.ts');

const evidenceOf = (assessment = createAssessment()): string => formatTargetEvidence(assessment.candidate);

describe('prepareCandidate', () => {
  beforeEach(() => {
    vi.mocked(selectLenses).mockReturnValue({ kind: 'selected', lenses: ['reliability'] });
  });

  it('forwards the assessment options and answers the assessed candidate with its lens choice', async () => {
    const ports = createReviewStartPortsMock();
    const request = {
      baseRef: 'main',
      committedOnly: true,
      escalateItem: 2,
      escalateReason: 'why',
      agent: 'claude-code',
    };

    const prepared = await prepareCandidate(ports, { ...request, focus: 'risk', locale: 'es' });

    expect(ports.assessor.assess).toHaveBeenCalledWith(request);
    expect(prepared).toEqual({
      kind: 'ready',
      assessment: createAssessment(),
      choice: { lenses: ['reliability'] },
    });
  });

  it('selects the lenses of the assessed risk with the requested focus and pair', async () => {
    const ports = createReviewStartPortsMock();
    vi.mocked(selectLenses).mockReturnValue({ kind: 'selected', lenses: ['risk'], lensesReason: 'auth' });

    const prepared = await prepareCandidate(ports, { focus: 'risk', lenses: ['risk'], lensesReason: 'auth' });

    expect(selectLenses).toHaveBeenCalledWith({
      risk: 'medium',
      focus: 'risk',
      lenses: ['risk'],
      lensesReason: 'auth',
    });
    expect(prepared).toMatchObject({ choice: { lenses: ['risk'], lensesReason: 'auth' } });
  });

  it('passes only the lens inputs that were given', async () => {
    await prepareCandidate(createReviewStartPortsMock(), {});

    expect(selectLenses).toHaveBeenCalledWith({ risk: 'medium' });
  });
});

describe('prepareCandidate: refusals and stale targets', () => {
  beforeEach(() => {
    vi.mocked(selectLenses).mockReturnValue({ kind: 'selected', lenses: ['reliability'] });
  });

  it('refuses with the assessment refusal', async () => {
    const ports = createReviewStartPortsMock();
    ports.assessor.assess.mockResolvedValue({ kind: 'refused', reason: 'no_pending_changes' });

    await expect(prepareCandidate(ports, {})).resolves.toEqual({ kind: 'refused', reason: 'no_pending_changes' });
    expect(selectLenses).not.toHaveBeenCalled();
  });

  it('refuses a malformed target evidence', async () => {
    await expect(prepareCandidate(createReviewStartPortsMock(), { targetEvidence: 'junk' })).resolves.toEqual({
      kind: 'refused',
      reason: 'target_evidence_invalid',
    });
  });

  it('refuses a target evidence that no longer matches the candidate', async () => {
    const stale = evidenceOf(
      createAssessment({ candidate: { ...createAssessment().candidate, candidateTree: 'f'.repeat(40) } }),
    );

    await expect(prepareCandidate(createReviewStartPortsMock(), { targetEvidence: stale })).resolves.toEqual({
      kind: 'refused',
      reason: 'stale_target_identity',
    });
  });

  it('accepts a target evidence that matches the candidate', async () => {
    await expect(
      prepareCandidate(createReviewStartPortsMock(), { targetEvidence: evidenceOf() }),
    ).resolves.toMatchObject({ kind: 'ready' });
  });

  it('reports a consumed target before selecting lenses', async () => {
    const ports = createReviewStartPortsMock();
    const consumed = createAssessment({ consumed: true });
    ports.assessor.assess.mockResolvedValue({ kind: 'assessed', assessment: consumed });

    await expect(prepareCandidate(ports, {})).resolves.toEqual({ kind: 'consumed', target: consumed.candidate });
    expect(selectLenses).not.toHaveBeenCalled();
  });

  it('refuses with the lens fault', async () => {
    vi.mocked(selectLenses).mockReturnValue({ kind: 'invalid', fault: 'lens_unknown' });

    await expect(prepareCandidate(createReviewStartPortsMock(), {})).resolves.toEqual({
      kind: 'refused',
      reason: 'lens_unknown',
    });
  });
});
