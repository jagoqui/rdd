import { createRoleRunner } from '#compose-capture-runner.ts';
import { runReviewerRole } from '#reviewer-backend/application/run-reviewer-role/run-reviewer-role.use-case.ts';
import { normalizeBaseUrl } from '#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts';

vi.mock('#reviewer-backend/application/run-reviewer-role/run-reviewer-role.use-case.ts');
vi.mock('#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts');

const reviewer = {
  baseUrl: 'https://llm.example/v1/',
  temperature: 0,
  roles: { lens: { model: 'a' }, refuter: { model: 'b' }, validator: { model: 'c' } },
};
const ports = { client: { complete: vi.fn() }, credentials: { apiKey: vi.fn(async () => undefined) } };

describe('createRoleRunner', () => {
  it('runs the role against the normalized endpoint of the frozen backend', async () => {
    vi.mocked(normalizeBaseUrl).mockReturnValue({ kind: 'valid', baseUrl: 'https://llm.example/v1' });
    vi.mocked(runReviewerRole).mockResolvedValue({ kind: 'completed', content: 'RAW' });

    await expect(createRoleRunner(ports).run({ reviewer, role: 'refuter', prompt: 'P' })).resolves.toEqual({
      kind: 'completed',
      content: 'RAW',
    });
    expect(normalizeBaseUrl).toHaveBeenCalledWith('https://llm.example/v1/');
    expect(runReviewerRole).toHaveBeenCalledWith(ports, {
      backend: { ...reviewer, baseUrl: 'https://llm.example/v1' },
      role: 'refuter',
      prompt: 'P',
    });
  });

  it('never calls the backend when the frozen endpoint no longer validates', async () => {
    vi.mocked(runReviewerRole).mockClear();
    vi.mocked(normalizeBaseUrl).mockReturnValue({ kind: 'invalid' });

    await expect(createRoleRunner(ports).run({ reviewer, role: 'lens', prompt: 'P' })).resolves.toEqual({
      kind: 'failed',
      reason: 'reviewer_endpoint_invalid',
    });
    expect(runReviewerRole).not.toHaveBeenCalled();
  });

  it('reports the run to the telemetry sink with names, size and tokens only, and still returns the outcome', async () => {
    vi.mocked(normalizeBaseUrl).mockReturnValue({ kind: 'valid', baseUrl: 'https://llm.example/v1' });
    const outcome = { kind: 'completed' as const, content: 'RAW ANSWER', usage: { inputTokens: 7, outputTokens: 3 } };
    vi.mocked(runReviewerRole).mockResolvedValue(outcome);
    const emitted: Array<object> = [];
    const telemetry = {
      sink: { emit: () => undefined, emitRole: (event: object) => emitted.push(event) },
      clock: { now: () => new Date(0) },
    };

    await expect(createRoleRunner(ports, telemetry).run({ reviewer, role: 'refuter', prompt: 'héllo' })).resolves.toBe(
      outcome,
    );
    expect(emitted).toEqual([
      {
        role: 'refuter',
        backend: 'llm_api',
        model: 'b',
        outcome: 'ok',
        contextBytes: 6,
        inputTokens: 7,
        outputTokens: 3,
        durationMs: 0,
        startedAt: new Date(0),
      },
    ]);
    expect(JSON.stringify(emitted)).not.toContain('RAW ANSWER');
    expect(JSON.stringify(emitted)).not.toContain('llm.example');
  });
});
