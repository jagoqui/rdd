import { realpathSync } from 'node:fs';
import { join } from 'node:path';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

import { REVIEWER_ENV, sandbox } from '#__test__/compose-review.harness.ts';
import { changedRepository, ESCALATION } from '#__test__/e1-cycle.fixture.ts';
import { bodyOf, fieldOf, review, textValue, tokensOfTransition } from '#__test__/e1-server.fixture.ts';
import { simulatedGateway } from '#__test__/e2-gateway.fixture.ts';
import { createReviewServer } from '#compose-server.ts';
import { startStreamableHttp } from '#http-entry/infrastructure/streamable-http-listener/streamable-http-listener.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createFakeWriteBackChannel } from '#tunnel/infrastructure/fake-write-back-channel/fake-write-back-channel.adapter.ts';

afterAll(() => sandbox.cleanup());

const connect = async (port: number) => {
  const client = new Client({ name: 'e2-http', version: '0.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`)));
  return client;
};

describe('E2 smoke: the gateway session over Streamable HTTP', () => {
  it('keeps the review on the write-back channel, so a new request reads what the last one froze', async () => {
    const worktree = changedRepository();
    const channel = createFakeWriteBackChannel();
    // The first status poll finds the mirror behind, so START waits one default interval for the sync.
    const { gateway, requests } = simulatedGateway(['stale', 'fresh']);
    const handle = await startStreamableHttp({
      host: '127.0.0.1',
      port: 0,
      bearerToken: undefined,
      createServer: () =>
        createReviewServer({
          workspace: worktree,
          env: REVIEWER_ENV,
          homeDir: sandbox.makeTempDir('rdd-home-'),
          platform: 'linux',
          commandRunner: { run: async () => ({ kind: 'not_started' }) },
          fetch: vi.fn().mockRejectedValue(new TypeError('no network in this test')),
          packageName: 'rdd-mcp',
          packageVersion: '1.2.3',
          entryFile: undefined,
          remote: {
            mirror: createNodeRepositoryFs(),
            channel,
            gateway,
            stateRoot: join(realpathSync(worktree), '.git', 'rdd'),
          },
        }),
    });
    try {
      const first = await connect(handle.port);
      const preflight = bodyOf(await review(first, ['status', ...ESCALATION]));
      const tokens = tokensOfTransition(fieldOf(preflight, 'next_transition'));
      const started = bodyOf(await review(first, ['start', ...tokens, '--consent=granted']));
      await first.close();

      const second = await connect(handle.port);
      const status = bodyOf(
        await review(second, ['status', `--lineage=${textValue(started, 'lineage_id')}`, '--next-transition']),
      );
      await second.close();

      expect(requests).toEqual(['sync']);
      expect(textValue(status, 'action')).toBe('collect');
    } finally {
      await handle.close();
    }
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
