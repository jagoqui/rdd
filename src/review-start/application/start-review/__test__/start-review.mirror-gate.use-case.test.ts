import {
  createAssessment,
  createRecordState,
  createReviewStartPortsMock,
} from '#review-start/application/__test__/review-start-ports.harness.ts';
import { buildRecordRequest } from '#review-start/application/build-record-request/build-record-request.ts';
import { prepareCandidate } from '#review-start/application/prepare-candidate/prepare-candidate.ts';
import { startReview } from '#review-start/application/start-review/start-review.use-case.ts';

vi.mock('#review-start/application/prepare-candidate/prepare-candidate.ts');
vi.mock('#review-start/application/build-record-request/build-record-request.ts');

describe('startReview: mirror freshness gate', () => {
  beforeEach(() => {
    vi.mocked(buildRecordRequest).mockReturnValue(createRecordState());
    vi.mocked(prepareCandidate).mockResolvedValue({
      kind: 'ready',
      assessment: createAssessment(),
      choice: { lenses: ['reliability'] },
    });
  });

  it('stops with the typed reason before assessing or freezing anything when the mirror is stale', async () => {
    const ports = { ...createReviewStartPortsMock(), mirror: { ensureFresh: vi.fn() } };
    ports.mirror.ensureFresh.mockResolvedValue({ kind: 'stale', reason: 'mirror_sync_timeout' });

    await expect(startReview(ports, { consent: 'granted' })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'mirror_stale',
      stop: { reason: 'mirror_sync_timeout' },
    });
    expect(prepareCandidate).not.toHaveBeenCalled();
    expect(ports.records.createOrReplayStart).not.toHaveBeenCalled();
  });

  it('continues to the candidate when the mirror is fresh', async () => {
    const ports = { ...createReviewStartPortsMock(), mirror: { ensureFresh: vi.fn() } };
    ports.mirror.ensureFresh.mockResolvedValue({ kind: 'fresh' });

    await startReview(ports, { consent: 'granted' });

    expect(prepareCandidate).toHaveBeenCalledTimes(1);
  });

  it('does not ask anything of a local server, which has no mirror', async () => {
    await startReview(createReviewStartPortsMock(), { consent: 'granted' });

    expect(prepareCandidate).toHaveBeenCalledTimes(1);
  });

  it('keeps the rdd_disabled stop ahead of the mirror check', async () => {
    const ports = { ...createReviewStartPortsMock(), mirror: { ensureFresh: vi.fn() } };
    ports.mode.authorize.mockResolvedValue({
      allowed: false,
      source: 'global',
      continuation: { kind: 'command', command: ['mode', 'enable'] },
    });

    await expect(startReview(ports, {})).resolves.toMatchObject({ reason_code: 'rdd_disabled' });
    expect(ports.mirror.ensureFresh).not.toHaveBeenCalled();
  });
});
