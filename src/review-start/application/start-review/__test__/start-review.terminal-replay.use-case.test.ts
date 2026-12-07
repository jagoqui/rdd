import {
  createAssessment,
  createRecord,
  createRecordState,
  createReviewStartPortsMock,
  IDENTITY,
} from '#review-start/application/__test__/review-start-ports.harness.ts';
import { buildRecordRequest } from '#review-start/application/build-record-request/build-record-request.ts';
import { prepareCandidate } from '#review-start/application/prepare-candidate/prepare-candidate.ts';
import { startReview } from '#review-start/application/start-review/start-review.use-case.ts';

vi.mock('#review-start/application/prepare-candidate/prepare-candidate.ts');
vi.mock('#review-start/application/build-record-request/build-record-request.ts');

describe('startReview: replay of a terminal lineage', () => {
  beforeEach(() => {
    vi.mocked(buildRecordRequest).mockReturnValue(createRecordState());
    vi.mocked(prepareCandidate).mockResolvedValue({
      kind: 'ready',
      assessment: createAssessment(),
      choice: { lenses: ['reliability'] },
    });
  });

  it.each(['invalidated', 'escalated'] as const)(
    'stops for a maintainer instead of replaying a %s lineage as reviewing',
    async (status) => {
      const ports = createReviewStartPortsMock();
      ports.records.createOrReplayStart.mockResolvedValue({ kind: 'replayed', record: createRecord({ status }) });

      await expect(startReview(ports, { consent: 'granted' })).resolves.toMatchObject({
        action: 'stop',
        reason_code: 'manual_intervention_required',
        target: { identity: IDENTITY },
      });
    },
  );
});
