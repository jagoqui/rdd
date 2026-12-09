import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

import { promptOf } from '#__test__/compose-capture.replies.ts';
import { REVIEWER_ENV, sandbox } from '#__test__/compose-review.harness.ts';
import type { RecordedReply } from '#__test__/e1-server.model.ts';
import { createReviewServer } from '#compose-server.ts';
import type { CommandRunner } from '#reviewer-backend/application/ports/command-runner.port.ts';

const NO_KEYCHAIN: CommandRunner = { run: async () => ({ kind: 'not_started' }) };

export const recordedBackend = (replies: Array<RecordedReply>) => {
  const prompts: Array<string> = [];
  const fetchStub: typeof fetch = async (_input, init) => {
    const prompt = promptOf(String(init?.body ?? ''));
    prompts.push(prompt);
    const reply = replies.shift();
    const content = reply === undefined ? 'no reply recorded' : reply(prompt);
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
  };
  return { prompts, fetchStub };
};

export const connectE1 = async (workspace: string, replies: Array<RecordedReply> = []) => {
  const backend = recordedBackend(replies);
  const server = createReviewServer({
    workspace,
    env: REVIEWER_ENV,
    homeDir: sandbox.makeTempDir('rdd-home-'),
    platform: 'linux',
    commandRunner: NO_KEYCHAIN,
    fetch: backend.fetchStub,
    packageName: 'rdd-mcp',
    packageVersion: '1.2.3',
    entryFile: undefined,
  });
  const client = new Client({ name: 'e1-client', version: '0.0.0' });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return { client, prompts: backend.prompts };
};

export const review = (client: Client, command: ReadonlyArray<string>) =>
  client.callTool({ name: 'review', arguments: { command: [...command] } });

export const bodyOf = (result: object): Record<string, unknown> => {
  const structured = 'structuredContent' in result ? result.structuredContent : undefined;
  if (typeof structured !== 'object' || structured === null) {
    throw new TypeError('expected a structured tool result');
  }
  return { ...structured };
};

export const fieldOf = (source: unknown, key: string): unknown =>
  typeof source === 'object' && source !== null && key in source ? Reflect.get(source, key) : undefined;

export const textValue = (source: unknown, key: string): string => {
  const value = fieldOf(source, key);
  if (typeof value !== 'string') {
    throw new TypeError(`expected a string field ${key} in ${JSON.stringify(source)}`);
  }
  return value;
};

export const tokensOfTransition = (transition: unknown): ReadonlyArray<string> => {
  const args = fieldOf(transition, 'arguments');
  return Array.isArray(args) ? args.map((entry) => textValue(entry, 'token')) : [];
};

export const argumentOfTransition = (transition: unknown, name: string): string => {
  const args = fieldOf(transition, 'arguments');
  const found = Array.isArray(args) ? args.find((entry) => fieldOf(entry, 'name') === name) : undefined;
  return textValue(found, 'value');
};

const isPlainObject = (source: unknown): source is Record<string, unknown> =>
  typeof source === 'object' && source !== null && Object.getPrototypeOf(source) === Object.prototype;

const PRESERVED_KEYS = ['isError', 'structuredContent'];

const snakeCase = (name: string): string => name.replaceAll(/[A-Z]/gu, (letter) => `_${letter.toLowerCase()}`);

const toWire = (shape: unknown): unknown => {
  if (Array.isArray(shape)) {
    return shape.map(toWire);
  }
  return isPlainObject(shape)
    ? Object.fromEntries(
        Object.entries(shape).map(([name, value]) => [
          PRESERVED_KEYS.includes(name) ? name : snakeCase(name),
          toWire(value),
        ]),
      )
    : shape;
};

export const wire = (shape: object): Record<string, unknown> => {
  const converted = toWire(shape);
  return isPlainObject(converted) ? converted : {};
};
