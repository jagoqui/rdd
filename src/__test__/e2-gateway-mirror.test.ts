import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { sandbox } from '#__test__/compose-review.harness.ts';
import { approvedAcknowledgement, changedRepository, driveToApproval, ESCALATION } from '#__test__/e1-cycle.fixture.ts';
import { bodyOf, fieldOf, review, textValue, tokensOfTransition } from '#__test__/e1-server.fixture.ts';
import type { RecordedReply } from '#__test__/e1-server.model.ts';
import { connectE2, simulatedGateway } from '#__test__/e2-gateway.fixture.ts';

afterAll(() => sandbox.cleanup());

const startGranted = async (client: Parameters<typeof review>[0]) => {
  const preflight = bodyOf(await review(client, ['status', ...ESCALATION]));
  const tokens = tokensOfTransition(fieldOf(preflight, 'next_transition'));
  return bodyOf(await review(client, ['start', ...tokens, '--consent=granted']));
};

describe('E2: the review cycle against the gateway mirror', () => {
  it('runs the whole cycle with its state on the write-back channel and none on the mirror', async () => {
    const worktree = changedRepository();
    const { gateway } = simulatedGateway(['fresh']);
    const replies: Array<RecordedReply> = [];
    const { client, channel, stateRoot } = await connectE2(worktree, gateway, replies);

    const lineage = textValue(await startGranted(client), 'lineage_id');
    const { final } = await driveToApproval(client, worktree, lineage, replies, false);
    const acknowledged = bodyOf(
      await review(client, ['acknowledge-approved', ...approvedAcknowledgement(final).tokens]),
    );

    expect(textValue(final, 'action')).toBe('execute');
    expect(fieldOf(acknowledged, 'schema')).toBe('rdd.review-acknowledged/v1');
    expect(await channel.list(join(stateRoot, 'review-transactions'))).toBeDefined();
    expect(existsSync(join(worktree, '.git', 'rdd', 'review-transactions'))).toBe(false);
  });

  it('asks the gateway for one sync when the mirror is behind and goes on once it is fresh', async () => {
    const worktree = changedRepository();
    const { gateway, requests } = simulatedGateway(['stale', 'stale', 'fresh']);
    const { client } = await connectE2(worktree, gateway);

    const started = await startGranted(client);

    expect(requests).toEqual(['sync']);
    expect(textValue(started, 'action')).not.toBe('stop');
    expect(textValue(started, 'lineage_id')).toMatch(/\S/u);
  });

  it('stops with mirror_stale and freezes nothing when the mirror never catches up', async () => {
    const worktree = changedRepository();
    const { gateway } = simulatedGateway(['stale']);
    const { client, channel, stateRoot } = await connectE2(worktree, gateway);

    const started = await startGranted(client);

    expect(started).toMatchObject({ action: 'stop' });
    expect(JSON.stringify(started)).toContain('mirror_stale');
    expect(await channel.list(join(stateRoot, 'review-transactions'))).toBeUndefined();
  });
});

// TEMP-DIAG: print the error the failure envelope hides.
vi.mock('#review-command/domain/failure-envelope/failure-code-of-error/failure-code-of-error.ts', async (original) => {
  const actual =
    await original<
      typeof import('#review-command/domain/failure-envelope/failure-code-of-error/failure-code-of-error.ts')
    >();
  return {
    ...actual,
    failureCodeOfError: (error: unknown) => {
      process.stderr.write(`TEMP-DIAG ${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`);
      return actual.failureCodeOfError(error);
    },
  };
});
