import { newRepository, write } from '#__test__/compose-review.harness.ts';
import { run, sandbox } from '#__test__/compose-verb-handlers-core.fixture.ts';

afterAll(() => sandbox.cleanup());

const changeSource = (worktree: string): void => write(worktree, 'src/a.ts', 'export const a = 2;\n');

describe('start verb over a real repository', () => {
  it('asks for consent first, then creates the review or records the refusal', async () => {
    const worktree = newRepository();
    changeSource(worktree);

    const prompt = await run(worktree, ['start']);
    expect(prompt).toMatchObject({
      isError: false,
      body: { schema: 'rdd.review-integration.consent/v3', action: 'consent_required' },
    });
    await expect(run(worktree, ['start', '--consent=declined'])).resolves.toMatchObject({
      isError: false,
      body: { action: 'declined', risk_level: 'medium' },
    });
    await expect(run(worktree, ['start', '--consent', 'granted', '--agent=claude-code'])).resolves.toMatchObject({
      isError: false,
      body: { action: 'created', state: 'reviewing', consent_channel: 'relay' },
    });
  });

  it('refuses a consent answer that is neither granted nor declined', async () => {
    const worktree = newRepository();
    changeSource(worktree);

    await expect(run(worktree, ['start', '--consent=maybe'])).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.start', code: 'request_invalid', message: expect.stringContaining('[consent]') },
    });
    await expect(run(worktree, ['start', '--contract=rdd.review-integration/v3'])).resolves.toMatchObject({
      isError: true,
      body: { code: 'contract_unsupported' },
    });
  });

  it('maps a refused START to a typed failure and keeps stops as wires', async () => {
    const worktree = newRepository();
    changeSource(worktree);

    await expect(
      run(worktree, ['start', '--consent=granted', '--lenses=bogus', '--lenses-reason=x']),
    ).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.start', code: 'lens_unknown' },
    });
    await expect(run(worktree, ['start', '--consent=granted', '--target-evidence=v1:nonsense'])).resolves.toMatchObject(
      {
        isError: true,
        body: { code: 'target_evidence_invalid' },
      },
    );
    await expect(run(worktree, ['start', '--consent=granted'], {})).resolves.toMatchObject({
      isError: false,
      body: { action: 'stop', reason_code: 'reviewer_backend_unavailable' },
    });
    await run(worktree, ['mode', 'disable', '--scope=clone']);
    await expect(run(worktree, ['start', '--consent=granted'])).resolves.toMatchObject({
      isError: false,
      body: { action: 'stop', reason_code: 'rdd_disabled' },
    });
  });

  it('closes a passive change and hands back the acknowledgement invocation', async () => {
    const worktree = newRepository();
    write(worktree, 'docs/readme.md', '# readme\nmore\n');

    await expect(run(worktree, ['start'])).resolves.toMatchObject({
      isError: false,
      body: { action: 'closed', state: 'approved', acknowledgement: { operation: 'review.acknowledge-approved' } },
    });
  });
});
