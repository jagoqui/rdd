import {
  createAssessment,
  createRecordState,
  createReviewStartPortsMock,
  IDENTITY,
} from '#review-start/application/__test__/review-start-ports.harness.ts';
import { buildRecordRequest } from '#review-start/application/build-record-request/build-record-request.ts';
import { prepareCandidate } from '#review-start/application/prepare-candidate/prepare-candidate.ts';
import { startReview } from '#review-start/application/start-review/start-review.use-case.ts';

vi.mock('#review-start/application/prepare-candidate/prepare-candidate.ts');
vi.mock('#review-start/application/build-record-request/build-record-request.ts');

describe('startReview: lens context budget gate', () => {
  beforeEach(() => {
    vi.mocked(buildRecordRequest).mockReturnValue(createRecordState());
    vi.mocked(prepareCandidate).mockResolvedValue({
      kind: 'ready',
      assessment: createAssessment(),
      choice: { lenses: ['reliability'] },
    });
  });

  it.each([{}, { consent: 'granted' as const }])(
    'stops before consent and persists nothing when the candidate is over its context budget (%j)',
    async (request) => {
      const ports = createReviewStartPortsMock();
      ports.budget.check.mockResolvedValue({ kind: 'over_budget' });

      await expect(startReview(ports, request)).resolves.toMatchObject({
        action: 'stop',
        reason_code: 'lens_context_budget_exceeded',
        target: { identity: IDENTITY },
      });
      expect(ports.consent.compose).not.toHaveBeenCalled();
      expect(ports.records.createOrReplayStart).not.toHaveBeenCalled();
    },
  );

  it('stops with the native stop when the candidate trees cannot be read', async () => {
    const ports = createReviewStartPortsMock();
    ports.budget.check.mockResolvedValue({ kind: 'unreadable' });

    await expect(startReview(ports, {})).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'native_stop_required',
    });
    expect(ports.records.createOrReplayStart).not.toHaveBeenCalled();
  });

  it('measures the assessed candidate and goes on when it fits', async () => {
    const ports = createReviewStartPortsMock();

    await startReview(ports, {});

    expect(ports.budget.check).toHaveBeenCalledWith(createAssessment().candidate);
    expect(ports.consent.compose).toHaveBeenCalledOnce();
  });

  it('does not measure the candidate when the consent was declined', async () => {
    const ports = createReviewStartPortsMock();

    await startReview(ports, { consent: 'declined' });

    expect(ports.budget.check).not.toHaveBeenCalled();
  });
});
