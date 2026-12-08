import { existsSync } from 'node:fs';

import { sandbox, transactionsDir } from '#__test__/compose-review.harness.ts';
import { abandonBinding, abandonCommand } from '#__test__/e1-binding.fixture.ts';
import { changedRepository, ESCALATION, startGranted } from '#__test__/e1-cycle.fixture.ts';
import {
  bodyOf,
  connectE1,
  fieldOf,
  review,
  textValue,
  tokensOfTransition,
  wire,
} from '#__test__/e1-server.fixture.ts';

afterAll(() => sandbox.cleanup());

const startTokens = async (client: Parameters<typeof review>[0]) => {
  const preflight = bodyOf(await review(client, ['status', ...ESCALATION]));
  return tokensOfTransition(fieldOf(preflight, 'next_transition'));
};

describe('E1 declined consent over the MCP review tool', () => {
  it('persists no lineage and no authority and leaves the target reviewable', async () => {
    const worktree = changedRepository();
    const { client } = await connectE1(worktree);
    const tokens = await startTokens(client);

    const declined = await review(client, ['start', ...tokens, '--consent=declined']);

    expect(declined).toMatchObject(wire({ isError: false, structuredContent: { action: 'declined' } }));
    expect(existsSync(transactionsDir(worktree))).toBe(false);
    expect(bodyOf(await review(client, ['status', ...ESCALATION]))).toMatchObject(
      wire({
        action: 'execute',
        reasonCode: 'fresh_target_ready',
      }),
    );
  });
});

describe('E1 mode off over the MCP review tool', () => {
  it('stops a mutating verb with rdd_disabled, its continuation and no state change', async () => {
    const worktree = changedRepository();
    const { client } = await connectE1(worktree);
    const tokens = await startTokens(client);
    await review(client, ['mode', 'disable', '--scope=clone']);

    const stopped = await review(client, ['start', ...tokens, '--consent=granted']);

    expect(stopped.structuredContent).toMatchObject(
      wire({
        action: 'stop',
        reasonCode: 'rdd_disabled',
        stop: { source: 'clone', continuation: { kind: 'command', command: ['mode', 'enable', '--scope', 'clone'] } },
      }),
    );
    expect(existsSync(transactionsDir(worktree))).toBe(false);
    expect(await client.callTool({ name: 'review_mode_status', arguments: {} })).toMatchObject(
      wire({
        structuredContent: { effective: 'off', source: 'clone' },
      }),
    );
  });

  it('refuses invalidate with rdd_disabled while abandon still disposes of the lineage', async () => {
    const worktree = changedRepository();
    const { client } = await connectE1(worktree);
    const started = await startGranted(client);
    const lineage = textValue(started, 'lineage_id');
    const revision = textValue(started, 'revision');
    await review(client, ['mode', 'disable', '--scope=clone']);

    const invalidated = await review(client, [
      'invalidate',
      `--lineage=${lineage}`,
      `--expected-revision=${revision}`,
      '--reason=wrong target',
    ]);
    const abandoned = await review(
      client,
      abandonCommand(lineage, revision, abandonBinding(worktree, lineage, revision)),
    );

    expect(invalidated).toMatchObject(
      wire({
        isError: true,
        structuredContent: {
          code: 'rdd_disabled',
          nextAction: 'stop',
          continuation: { operation: 'read_resource', uri: 'rdd://contract/orchestrator' },
        },
      }),
    );
    expect(abandoned).toMatchObject(
      wire({
        isError: false,
        structuredContent: { schema: 'rdd.review-abandoned/v1', lineageId: lineage, authority: 'discarded' },
      }),
    );
  });
});
