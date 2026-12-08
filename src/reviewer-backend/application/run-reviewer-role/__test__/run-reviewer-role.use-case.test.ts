import type { ReviewerChatOutcome } from '#reviewer-backend/application/ports/reviewer-chat-client.port.ts';
import { runReviewerRole } from '#reviewer-backend/application/run-reviewer-role/run-reviewer-role.use-case.ts';

const backend = {
  baseUrl: 'https://api.example.com/v1',
  temperature: 0,
  roles: {
    lens: { model: 'lens-model' },
    refuter: { model: 'refuter-model', reasoningEffort: 'high' },
    validator: { model: 'validator-model' },
  },
};

const ports = (apiKey: string | undefined) => ({
  client: { complete: vi.fn(async (): Promise<ReviewerChatOutcome> => ({ kind: 'completed', content: 'raw reply' })) },
  credentials: { apiKey: vi.fn(async () => apiKey) },
});

describe('runReviewerRole', () => {
  it('sends the prompt to the frozen backend with the model of the role and returns the raw reply', async () => {
    const wired = ports('sk-1');

    await expect(runReviewerRole(wired, { backend, role: 'lens', prompt: 'review this' })).resolves.toEqual({
      kind: 'completed',
      content: 'raw reply',
    });
    expect(wired.client.complete).toHaveBeenCalledWith({
      baseUrl: 'https://api.example.com/v1',
      apiKey: 'sk-1',
      model: 'lens-model',
      temperature: 0,
      prompt: 'review this',
      timeoutMs: 600_000,
    });
  });

  it('passes the reasoning effort only when the role has one', async () => {
    const wired = ports('sk-1');

    await runReviewerRole(wired, { backend, role: 'refuter', prompt: 'p' });

    expect(wired.client.complete).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'refuter-model', reasoningEffort: 'high' }),
    );
  });

  it('fails with a typed reason and never calls the provider when the credential is gone', async () => {
    const wired = ports(undefined);

    await expect(runReviewerRole(wired, { backend, role: 'validator', prompt: 'p' })).resolves.toEqual({
      kind: 'failed',
      reason: 'credential_missing',
    });
    expect(wired.client.complete).not.toHaveBeenCalled();
  });

  it('returns the failure of the client unchanged', async () => {
    const wired = ports('sk-1');
    wired.client.complete.mockResolvedValue({ kind: 'failed', reason: 'timeout' });

    await expect(runReviewerRole(wired, { backend, role: 'lens', prompt: 'p' })).resolves.toEqual({
      kind: 'failed',
      reason: 'timeout',
    });
  });
});
