import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { ElicitationCompleteNotificationSchema, ElicitRequestSchema } from '@modelcontextprotocol/sdk/types.js';

import { sandbox } from '#__test__/compose-review.harness.ts';
import { createReviewServer } from '#compose-server.ts';
import type { WorkspaceConnector } from '#mirror/application/ports/workspace-connector.port.ts';
import type { CommandRunner } from '#reviewer-backend/application/ports/command-runner.port.ts';

interface ElicitationAnswer {
  [key: string]: unknown;
  action: 'accept' | 'decline' | 'cancel';
  content?: Record<string, string>;
}

interface ConnectOptions {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly elicitation?: (message: string) => ElicitationAnswer;
  // Declares URL-mode elicitation and answers it; the request carries only the link.
  readonly urlElicitation?: (request: { message: string; url: string; elicitationId: string }) => ElicitationAnswer;
  readonly onElicitationComplete?: (elicitationId: string) => void;
  // The native-command seam of the OS keychain; the default runs nothing, so a test never touches the real keychain.
  readonly commandRunner?: CommandRunner;
  readonly platform?: NodeJS.Platform;
  // A gateway session's connector probe; absent means local stdio, which always has its workspace.
  readonly connector?: WorkspaceConnector;
  // Replaces the default fetch, which rejects every call; a telemetry test uses it to see what leaves the process.
  readonly fetch?: typeof fetch;
}

const NO_KEYCHAIN: CommandRunner = { run: async () => ({ kind: 'not_started' }) };

// A secret-tool stand-in: `store` keeps what arrives on stdin and `lookup` answers it, like libsecret does.
export const createFakeSecretTool = (initial?: string) => {
  let stored = initial;
  const runner: CommandRunner = {
    run: async ({ args, stdin }) => {
      if (args[0] === 'store') {
        stored = stdin;
        return { kind: 'exited', exitCode: 0, stdout: '' };
      }
      return stored === undefined
        ? { kind: 'exited', exitCode: 1, stdout: '' }
        : { kind: 'exited', exitCode: 0, stdout: stored };
    },
  };
  return { runner, stored: () => stored };
};

const declaredElicitation = ({ elicitation, urlElicitation }: ConnectOptions) =>
  elicitation === undefined && urlElicitation === undefined
    ? undefined
    : {
        capabilities: {
          elicitation: {
            ...(elicitation === undefined ? {} : { form: {} }),
            ...(urlElicitation === undefined ? {} : { url: {} }),
          },
        },
      };

export const connect = async (workspace: string, options: ConnectOptions = {}) => {
  const { env = {}, elicitation, urlElicitation, onElicitationComplete } = options;
  const server = createReviewServer({
    workspace,
    env,
    homeDir: sandbox.makeTempDir('rdd-home-'),
    platform: options.platform ?? 'linux',
    ...(options.connector === undefined ? {} : { connector: options.connector }),
    commandRunner: options.commandRunner ?? NO_KEYCHAIN,
    fetch: options.fetch ?? vi.fn().mockRejectedValue(new TypeError('no network in this test')),
    packageName: 'rdd-mcp',
    packageVersion: '1.2.3',
    entryFile: undefined,
  });
  const client = new Client({ name: 'minimal-client', version: '0.0.0' }, declaredElicitation(options));
  if (elicitation !== undefined || urlElicitation !== undefined) {
    client.setRequestHandler(ElicitRequestSchema, ({ params }): ElicitationAnswer => {
      if (params.mode === 'url' && urlElicitation !== undefined) {
        return urlElicitation({ message: params.message, url: params.url, elicitationId: params.elicitationId });
      }
      return elicitation === undefined ? { action: 'cancel' } : elicitation(params.message);
    });
  }
  if (onElicitationComplete !== undefined) {
    client.setNotificationHandler(ElicitationCompleteNotificationSchema, ({ params }) =>
      onElicitationComplete(params.elicitationId),
    );
  }
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return client;
};

export const callReview = (client: Client, command: ReadonlyArray<string>) =>
  client.callTool({ name: 'review', arguments: { command: [...command] } });

export const textOf = (contents: ReadonlyArray<object>): string => {
  const [first] = contents;
  const text = first !== undefined && 'text' in first ? first.text : undefined;
  if (typeof text !== 'string') {
    throw new TypeError('expected a text resource');
  }
  return text;
};

// The structured body of a tool result, which the SDK types as unknown.
export const bodyOf = (result: object): Record<string, unknown> => {
  const structured = 'structuredContent' in result ? result.structuredContent : undefined;
  if (typeof structured !== 'object' || structured === null) {
    throw new TypeError('expected a structured tool result');
  }
  return { ...structured };
};
