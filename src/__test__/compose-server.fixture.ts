import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { ElicitRequestSchema } from '@modelcontextprotocol/sdk/types.js';

import { sandbox } from '#__test__/compose-review.harness.ts';
import { createReviewServer } from '#compose-server.ts';

interface ConnectOptions {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly elicitation?: (message: string) => {
    action: 'accept' | 'decline' | 'cancel';
    content?: Record<string, string>;
  };
}

export const connect = async (workspace: string, { env = {}, elicitation }: ConnectOptions = {}) => {
  const server = createReviewServer({
    workspace,
    env,
    homeDir: sandbox.makeTempDir('rdd-home-'),
    fetch: vi.fn().mockRejectedValue(new TypeError('no network in this test')),
    packageName: 'rdd-mcp',
    packageVersion: '1.2.3',
    entryFile: undefined,
  });
  const client = new Client(
    { name: 'minimal-client', version: '0.0.0' },
    elicitation === undefined ? undefined : { capabilities: { elicitation: { form: {} } } },
  );
  if (elicitation !== undefined) {
    client.setRequestHandler(ElicitRequestSchema, ({ params }) => elicitation(params.message));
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
