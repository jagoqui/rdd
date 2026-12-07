import {
  createAssessment,
  createReviewStartPortsMock,
  IDENTITY,
} from '#review-start/application/__test__/review-start-ports.harness.ts';
import { prepareCandidate } from '#review-start/application/prepare-candidate/prepare-candidate.ts';
import { statusPreflight } from '#review-start/application/status-preflight/status-preflight.use-case.ts';

vi.mock('#review-start/application/prepare-candidate/prepare-candidate.ts');

const ready = (assessment = createAssessment()) =>
  vi.mocked(prepareCandidate).mockResolvedValue({ kind: 'ready', assessment, choice: { lenses: ['reliability'] } });

describe('statusPreflight', () => {
  it('answers exactly one fresh START invocation bound to the frozen target evidence', async () => {
    ready();

    const wire = await statusPreflight(createReviewStartPortsMock(), {});

    expect(wire).toMatchObject({
      schema: 'rdd.review-status/v1',
      action: 'execute',
      reason_code: 'fresh_target_ready',
      target: { kind: 'current-changes', identity: IDENTITY },
      next_transition: { kind: 'execute', operation: 'review.start', reason_code: 'fresh_target_ready' },
    });
    expect(wire).toMatchObject({
      next_transition: {
        arguments: [
          { token: '--contract=rdd.review-integration/v2' },
          {
            token: `--target-evidence=v1:current-changes:${'a'.repeat(40)}:${'b'.repeat(40)}:sha256:${'d'.repeat(64)}`,
          },
        ],
      },
    });
  });

  it('echoes the request options in the START invocation', async () => {
    ready(createAssessment({ candidate: { ...createAssessment().candidate, kind: 'base-diff', baseRef: 'main' } }));
    const request = {
      baseRef: 'main',
      committedOnly: true,
      agent: 'claude-code',
      lenses: ['risk'],
      lensesReason: 'auth',
      escalateItem: 2,
      escalateReason: 'guard',
      locale: 'es',
    };

    const wire = await statusPreflight(createReviewStartPortsMock(), request);

    expect(prepareCandidate).toHaveBeenCalledWith(expect.anything(), request);
    expect(wire).toMatchObject({ target: { base_ref: 'main' } });
    expect(wire).toMatchObject({
      next_transition: {
        arguments: expect.arrayContaining([
          expect.objectContaining({ token: '--base-ref=main' }),
          expect.objectContaining({ token: '--committed-only=true' }),
          expect.objectContaining({ token: '--lenses=risk' }),
          expect.objectContaining({ token: '--lenses-reason=auth' }),
          expect.objectContaining({ token: '--escalate-item=2' }),
          expect.objectContaining({ token: '--escalate-reason=guard' }),
          expect.objectContaining({ token: '--agent=claude-code' }),
          expect.objectContaining({ token: '--locale=es' }),
        ]),
      },
    });
  });
});

describe('statusPreflight: stops and refusals', () => {
  it('stops when the target was already acknowledged', async () => {
    const target = createAssessment().candidate;
    vi.mocked(prepareCandidate).mockResolvedValue({ kind: 'consumed', target });

    await expect(statusPreflight(createReviewStartPortsMock(), {})).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'target_already_acknowledged',
      target: { identity: IDENTITY },
    });
  });

  it.each(['acknowledged_predecessor_passive_delta', 'acknowledged_boundary_reaches_head'] as const)(
    'stops on the %s boundary stop with the target',
    async (code) => {
      const target = createAssessment().candidate;
      vi.mocked(prepareCandidate).mockResolvedValue({ kind: 'boundary_stop', code, target });

      await expect(statusPreflight(createReviewStartPortsMock(), {})).resolves.toMatchObject({
        action: 'stop',
        reason_code: code,
        target: { identity: IDENTITY },
      });
    },
  );

  it('answers a typed refusal when the candidate cannot be assessed', async () => {
    vi.mocked(prepareCandidate).mockResolvedValue({ kind: 'refused', reason: 'no_pending_changes' });

    await expect(statusPreflight(createReviewStartPortsMock(), {})).resolves.toMatchObject({
      action: 'refused',
      reason_code: 'no_pending_changes',
    });
  });

  it('reads with the read gate and still answers when RDD is disabled for mutations', async () => {
    ready();
    const ports = createReviewStartPortsMock();

    await statusPreflight(ports, {});

    expect(ports.mode.authorize).toHaveBeenCalledWith('read');
  });

  it('stops with the mode continuation when even the read gate refuses', async () => {
    const ports = createReviewStartPortsMock();
    const continuation = { kind: 'command', command: ['mode', 'enable', '--scope', 'global'] } as const;
    ports.mode.authorize.mockResolvedValue({ allowed: false, source: 'global', continuation });

    await expect(statusPreflight(ports, {})).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'rdd_disabled',
      stop: { source: 'global', continuation },
    });
    expect(prepareCandidate).not.toHaveBeenCalled();
  });
});
