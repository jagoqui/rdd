import {
  createAssessment,
  createRecordState,
  createReviewerBackend,
  createReviewStartPortsMock,
  IDENTITY,
} from '#review-start/application/__test__/review-start-ports.harness.ts';
import { buildRecordRequest } from '#review-start/application/build-record-request/build-record-request.ts';
import { prepareCandidate } from '#review-start/application/prepare-candidate/prepare-candidate.ts';
import { startReview } from '#review-start/application/start-review/start-review.use-case.ts';

vi.mock('#review-start/application/prepare-candidate/prepare-candidate.ts');
vi.mock('#review-start/application/build-record-request/build-record-request.ts');

const frozen = createRecordState();
const ready = (assessment = createAssessment()) =>
  vi.mocked(prepareCandidate).mockResolvedValue({ kind: 'ready', assessment, choice: { lenses: ['reliability'] } });

describe('startReview: reviewer backend gate', () => {
  beforeEach(() => {
    vi.mocked(buildRecordRequest).mockReturnValue(frozen);
    ready();
  });

  it.each([{}, { consent: 'granted' as const }])(
    'stops with the typed reason before consent and persists nothing when the backend is unusable (%j)',
    async (request) => {
      const ports = createReviewStartPortsMock();
      ports.backend.resolve.mockResolvedValue({ kind: 'unavailable', reason: 'reviewer_credential_missing' });

      await expect(startReview(ports, request)).resolves.toMatchObject({
        action: 'stop',
        reason_code: 'reviewer_backend_unavailable',
        target: { identity: IDENTITY },
        stop: { reason: 'reviewer_credential_missing' },
      });
      expect(ports.consent.compose).not.toHaveBeenCalled();
      expect(ports.records.createOrReplayStart).not.toHaveBeenCalled();
    },
  );

  it('does not consult the backend when the consent was declined', async () => {
    const ports = createReviewStartPortsMock();

    await startReview(ports, { consent: 'declined' });

    expect(ports.backend.resolve).not.toHaveBeenCalled();
  });

  it('freezes the resolved backend into the record on granted consent', async () => {
    const ports = createReviewStartPortsMock();

    await startReview(ports, { consent: 'granted' });

    expect(buildRecordRequest).toHaveBeenCalledWith(expect.objectContaining({ reviewer: createReviewerBackend() }));
  });

  it('composes the consent envelope once the backend is usable', async () => {
    const ports = createReviewStartPortsMock();

    await startReview(ports, {});

    expect(ports.backend.resolve).toHaveBeenCalledOnce();
    expect(ports.consent.compose).toHaveBeenCalledOnce();
  });
});
