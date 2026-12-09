import { realpathSync } from 'node:fs';
import { join } from 'node:path';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

import { REVIEWER_ENV, sandbox } from '#__test__/compose-review.harness.ts';
import { recordedBackend } from '#__test__/e1-server.fixture.ts';
import type { RecordedReply } from '#__test__/e1-server.model.ts';
import { createReviewServer } from '#compose-server.ts';
import type { MirrorGateway, MirrorStatus } from '#mirror/application/ports/mirror-gateway.port.ts';
import type { CommandRunner } from '#reviewer-backend/application/ports/command-runner.port.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createFakeWriteBackChannel } from '#tunnel/infrastructure/fake-write-back-channel/fake-write-back-channel.adapter.ts';
import type { FakeWriteBackChannelOptions } from '#tunnel/infrastructure/fake-write-back-channel/fake-write-back-channel.model.ts';

const NO_KEYCHAIN: CommandRunner = { run: async () => ({ kind: 'not_started' }) };

// The simulated gateway: the mirror is a real directory the server may only read, the state subtree lives behind the
// fake write-back channel, and the mirror status is whatever the test says it is.
export const simulatedGateway = (statuses: Array<MirrorStatus['state']>) => {
  const requests: Array<string> = [];
  let last: MirrorStatus['state'] = 'fresh';
  const gateway: MirrorGateway = {
    status: async () => {
      last = statuses.shift() ?? last;
      return { state: last };
    },
    requestSync: async () => {
      requests.push('sync');
    },
  };
  return { gateway, requests };
};

export const connectE2 = async (
  worktree: string,
  gateway: MirrorGateway,
  replies: Array<RecordedReply> = [],
  channelOptions: FakeWriteBackChannelOptions = {},
) => {
  const backend = recordedBackend(replies);
  const channel = createFakeWriteBackChannel(channelOptions);
  // The engine works on the canonical worktree path; /var is a symlink to /private/var on macOS.
  const stateRoot = join(realpathSync.native(worktree), '.git', 'rdd');
  const server = createReviewServer({
    workspace: worktree,
    env: REVIEWER_ENV,
    homeDir: sandbox.makeTempDir('rdd-home-'),
    platform: 'linux',
    commandRunner: NO_KEYCHAIN,
    fetch: backend.fetchStub,
    packageName: 'rdd-mcp',
    packageVersion: '1.2.3',
    entryFile: undefined,
    remote: {
      mirror: createNodeRepositoryFs(),
      channel,
      gateway,
      stateRoot,
      sync: { attempts: 2, intervalMs: 0, sleep: async () => undefined },
    },
  });
  const client = new Client({ name: 'e2-client', version: '0.0.0' });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return { client, channel, stateRoot };
};
