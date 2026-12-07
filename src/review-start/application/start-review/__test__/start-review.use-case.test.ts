import {
  createAssessment,
  createRecord,
  createRecordState,
  createReviewStartPortsMock,
  IDENTITY,
  LINEAGE,
  TOKEN,
} from '#review-start/application/__test__/review-start-ports.harness.ts';
import { buildRecordRequest } from '#review-start/application/build-record-request/build-record-request.ts';
import type { StartRecordRequest } from '#review-start/application/ports/start-record-store.port.ts';
import { prepareCandidate } from '#review-start/application/prepare-candidate/prepare-candidate.ts';
import { startReview } from '#review-start/application/start-review/start-review.use-case.ts';

vi.mock('#review-start/application/prepare-candidate/prepare-candidate.ts');
vi.mock('#review-start/application/build-record-request/build-record-request.ts');

const frozen: StartRecordRequest = createRecordState();
const ready = (assessment = createAssessment()) =>
  vi.mocked(prepareCandidate).mockResolvedValue({ kind: 'ready', assessment, choice: { lenses: ['reliability'] } });

describe('startReview: gate and refusals', () => {
  beforeEach(() => {
    vi.mocked(buildRecordRequest).mockReturnValue(frozen);
  });

  it('stops with the mode continuation before touching the repository when RDD is disabled', async () => {
    const ports = createReviewStartPortsMock();
    const continuation = { kind: 'setting', key: 'capabilities.rdd.enabled', value: true } as const;
    ports.mode.authorize.mockResolvedValue({ allowed: false, source: 'workspace', continuation });

    await expect(startReview(ports, { consent: 'granted' })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'rdd_disabled',
      stop: { source: 'workspace', continuation },
    });
    expect(ports.mode.authorize).toHaveBeenCalledWith('mutate');
    expect(prepareCandidate).not.toHaveBeenCalled();
    expect(ports.records.createOrReplayStart).not.toHaveBeenCalled();
  });

  it('refuses with the typed code and persists nothing', async () => {
    const ports = createReviewStartPortsMock();
    vi.mocked(prepareCandidate).mockResolvedValue({ kind: 'refused', reason: 'stale_target_identity' });

    await expect(startReview(ports, { targetEvidence: 'v1:x' })).resolves.toMatchObject({
      action: 'refused',
      reason_code: 'stale_target_identity',
    });
    expect(prepareCandidate).toHaveBeenCalledWith(ports, { targetEvidence: 'v1:x' });
    expect(ports.records.createOrReplayStart).not.toHaveBeenCalled();
  });

  it('stops on a target that was already acknowledged', async () => {
    const ports = createReviewStartPortsMock();
    vi.mocked(prepareCandidate).mockResolvedValue({ kind: 'consumed', target: createAssessment().candidate });

    await expect(startReview(ports, { consent: 'granted' })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'target_already_acknowledged',
      target: { identity: IDENTITY },
    });
    expect(ports.records.createOrReplayStart).not.toHaveBeenCalled();
  });
});

describe('startReview: passive candidates', () => {
  beforeEach(() => {
    vi.mocked(buildRecordRequest).mockReturnValue(frozen);
  });

  it('closes approved with a fresh acknowledgement token and never asks for consent', async () => {
    const ports = createReviewStartPortsMock();
    const assessment = createAssessment({ risk: 'passive' });
    ready(assessment);
    const record = createRecord({
      status: 'approved',
      tier: 'passive',
      lenses: [],
      consentChannel: 'none',
      acknowledgementToken: TOKEN,
    });
    ports.records.createOrReplayStart.mockResolvedValue({ kind: 'created', record });

    const wire = await startReview(ports, {});

    expect(buildRecordRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        worktree: '/repo',
        lineage: LINEAGE,
        assessment,
        closure: { status: 'approved', consentChannel: 'none', acknowledgementToken: TOKEN },
      }),
    );
    expect(ports.records.lineageFor).toHaveBeenCalledWith({ worktree: '/repo', targetIdentity: IDENTITY });
    expect(ports.records.createOrReplayStart).toHaveBeenCalledWith(frozen);
    expect(ports.consent.compose).not.toHaveBeenCalled();
    expect(ports.backend.resolve).not.toHaveBeenCalled();
    expect(wire).toMatchObject({
      action: 'closed',
      state: 'approved',
      acknowledgement: { operation: 'review.acknowledge-approved' },
    });
  });

  it('closes again on a replay and answers the stored acknowledgement', async () => {
    const ports = createReviewStartPortsMock();
    ready(createAssessment({ risk: 'passive' }));
    const record = createRecord({
      status: 'approved',
      tier: 'passive',
      lenses: [],
      consentChannel: 'none',
      acknowledgementToken: 'a'.repeat(64),
    });
    ports.records.createOrReplayStart.mockResolvedValue({ kind: 'replayed', record });

    await expect(startReview(ports, { consent: 'declined' })).resolves.toMatchObject({
      action: 'closed',
      acknowledgement: { arguments: expect.arrayContaining([expect.objectContaining({ value: 'a'.repeat(64) })]) },
    });
  });
});

describe('startReview: medium and high candidates', () => {
  beforeEach(() => {
    vi.mocked(buildRecordRequest).mockReturnValue(frozen);
    ready();
  });

  it('answers the consent envelope with the echoed START arguments and persists nothing', async () => {
    const ports = createReviewStartPortsMock();

    const wire = await startReview(ports, {
      baseRef: 'main',
      locale: 'es',
      agent: 'claude-code',
      targetEvidence: 'ignored',
    });

    expect(wire).toMatchObject({ schema: 'rdd.review-integration.consent/v3', action: 'consent_required' });
    expect(ports.consent.compose).toHaveBeenCalledWith({
      risk: 'medium',
      reasons: createAssessment().reasons,
      changedPaths: 2,
      changedLines: 10,
      locale: 'es',
      startArguments: [
        { name: 'contract', value: 'rdd.review-integration/v2' },
        { name: 'agent', value: 'claude-code' },
        {
          name: 'target-evidence',
          value: `v1:current-changes:${'a'.repeat(40)}:${'b'.repeat(40)}:sha256:${'d'.repeat(64)}`,
        },
        { name: 'base-ref', value: 'main' },
        { name: 'locale', value: 'es' },
      ],
    });
    expect(ports.records.createOrReplayStart).not.toHaveBeenCalled();
    expect(ports.tokens.next).not.toHaveBeenCalled();
  });

  it('composes the envelope without a locale when none was requested', async () => {
    const ports = createReviewStartPortsMock();
    ready(createAssessment({ risk: 'high' }));

    await startReview(ports, {});

    expect(ports.consent.compose).toHaveBeenCalledWith(expect.not.objectContaining({ locale: expect.anything() }));
    expect(ports.consent.compose).toHaveBeenCalledWith(expect.objectContaining({ risk: 'high' }));
  });

  it('answers declined with the counts and persists nothing', async () => {
    const ports = createReviewStartPortsMock();

    await expect(startReview(ports, { consent: 'declined' })).resolves.toEqual({
      schema: 'rdd.review-integration.start/v4',
      contract: 'rdd.review-integration/v2',
      operation: 'review.start',
      action: 'declined',
      risk_level: 'medium',
      changed_files: 2,
      changed_lines: 10,
    });
    expect(ports.records.createOrReplayStart).not.toHaveBeenCalled();
  });
});

describe('startReview: granted consent', () => {
  beforeEach(() => {
    vi.mocked(buildRecordRequest).mockReturnValue(frozen);
    ready();
  });

  it('creates the reviewing record on granted consent through the relay channel', async () => {
    const ports = createReviewStartPortsMock();

    const wire = await startReview(ports, { consent: 'granted', agent: 'claude-code' });

    expect(buildRecordRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        closure: { status: 'reviewing', consentChannel: 'relay' },
        agent: 'claude-code',
      }),
    );
    expect(wire).toMatchObject({
      action: 'created',
      state: 'reviewing',
      next_transition: { reason_code: 'review_status_required' },
    });
  });

  it('replays an exact repeat', async () => {
    const ports = createReviewStartPortsMock();
    ports.records.createOrReplayStart.mockResolvedValue({ kind: 'replayed', record: createRecord() });

    await expect(startReview(ports, { consent: 'granted' })).resolves.toMatchObject({ action: 'replayed' });
  });

  it('stops with the existing lineage when the target is bound to another selection', async () => {
    const ports = createReviewStartPortsMock();
    ports.records.createOrReplayStart.mockResolvedValue({ kind: 'occupied', lineage: 'review-existing' });

    await expect(startReview(ports, { consent: 'granted' })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'transaction_already_bound',
      lineage_id: 'review-existing',
      target: { identity: IDENTITY },
    });
  });
});
