import {
  createAssessment,
  createReviewStartPortsMock,
  IDENTITY,
} from '#review-start/application/__test__/review-start-ports.harness.ts';
import { prepareCandidate } from '#review-start/application/prepare-candidate/prepare-candidate.ts';
import { startReview } from '#review-start/application/start-review/start-review.use-case.ts';

vi.mock('#review-start/application/prepare-candidate/prepare-candidate.ts');

describe('startReview: acknowledged boundary stops', () => {
  it.each(['acknowledged_predecessor_passive_delta', 'acknowledged_boundary_reaches_head'] as const)(
    'stops on the %s boundary stop with the target and creates nothing',
    async (code) => {
      const ports = createReviewStartPortsMock();
      vi.mocked(prepareCandidate).mockResolvedValue({
        kind: 'boundary_stop',
        code,
        target: createAssessment().candidate,
      });

      await expect(startReview(ports, { consent: 'granted' })).resolves.toMatchObject({
        action: 'stop',
        reason_code: code,
        target: { identity: IDENTITY },
      });
      expect(ports.records.createOrReplayStart).not.toHaveBeenCalled();
    },
  );
});
