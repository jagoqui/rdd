import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import type { ReviewerChatCall } from '#reviewer-backend/application/ports/reviewer-chat-client.port.ts';
import { createOpenAiCompatibleChatClient } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/create-openai-compatible-chat-client/create-openai-compatible-chat-client.ts';
import { REASONING_EFFORT_KEY } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/openai-compatible-chat-client.constants.ts';

interface Received {
  readonly path: string;
  readonly authorization: string | undefined;
  readonly contentType: string | undefined;
  readonly body: string;
}

const received: Array<Received> = [];
let server: Server;
let origin = '';

const portOf = (listening: Server): number => {
  const address = listening.address();
  if (address === null || typeof address === 'string') {
    throw new Error('server is not listening on a port');
  }
  return address.port;
};

const readBody = async (request: IncomingMessage): Promise<string> => {
  const chunks: Array<Buffer> = [];
  for await (const chunk of request) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
};

const reply = (response: ServerResponse, status: number, body: string, headers: Record<string, string> = {}): void => {
  response.writeHead(status, headers);
  response.end(body);
};

const COMPLETION = JSON.stringify({ choices: [{ message: { content: '{"verdict":"raw"}\n' } }] });

const answers: Readonly<Record<string, (response: ServerResponse) => void>> = {
  ok: (response) => reply(response, 200, COMPLETION),
  unauthorized: (response) => reply(response, 401, 'no'),
  limited: (response) => reply(response, 429, 'slow down'),
  broken: (response) => reply(response, 500, 'oops'),
  redirect: (response) => reply(response, 302, '', { location: `${origin}/second/chat/completions` }),
  huge: (response) => reply(response, 200, 'x'.repeat(4096)),
  malformed: (response) => reply(response, 200, '{not json'),
  hang: () => undefined,
};

const route = (request: IncomingMessage, response: ServerResponse): void => {
  const mode = (request.url ?? '').split('/')[1] ?? '';
  (answers[mode] ?? ((fallback) => reply(fallback, 404, 'unexpected')))(response);
};

beforeAll(async () => {
  server = createServer((request, response) => {
    void readBody(request).then((body) => {
      received.push({
        path: request.url ?? '',
        authorization: request.headers.authorization,
        contentType: request.headers['content-type'],
        body,
      });
      route(request, response);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${portOf(server)}`;
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

beforeEach(() => {
  received.length = 0;
});

const callFor = (mode: string, timeoutMs = 5000): ReviewerChatCall => ({
  baseUrl: `${origin}/${mode}`,
  apiKey: 'sk-integration',
  model: 'model-x',
  temperature: 0,
  prompt: 'the prompt',
  timeoutMs,
});

const client = createOpenAiCompatibleChatClient({ fetch, maxResponseBytes: 1024 });

describe('createOpenAiCompatibleChatClient against a real local server', () => {
  it('returns the raw assistant content of a successful call', async () => {
    await expect(client.complete(callFor('ok'))).resolves.toEqual({
      kind: 'completed',
      content: '{"verdict":"raw"}\n',
    });
  });

  it('sends exactly one user message, no tools and the Bearer credential, in a single request', async () => {
    await client.complete({ ...callFor('ok'), reasoningEffort: 'low' });

    expect(received).toHaveLength(1);
    const [request] = received;
    expect(request?.path).toBe('/ok/chat/completions');
    expect(request?.authorization).toBe('Bearer sk-integration');
    expect(request?.contentType).toBe('application/json');
    expect(JSON.parse(request?.body ?? '')).toEqual({
      model: 'model-x',
      messages: [{ role: 'user', content: 'the prompt' }],
      temperature: 0,
      [REASONING_EFFORT_KEY]: 'low',
    });
  });

  it.each([
    ['unauthorized', 'unauthorized'],
    ['limited', 'rate_limited'],
    ['broken', 'server_error'],
    ['missing', 'rejected'],
  ])('maps the %s endpoint to %s', async (mode, reason) => {
    await expect(client.complete(callFor(mode))).resolves.toEqual({ kind: 'failed', reason });
  });

  it('refuses a redirect and never sends a second request', async () => {
    await expect(client.complete(callFor('redirect'))).resolves.toEqual({ kind: 'failed', reason: 'redirected' });
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(received.map((request) => request.path)).toEqual(['/redirect/chat/completions']);
  });

  it('refuses a body over the cap', async () => {
    await expect(client.complete(callFor('huge'))).resolves.toEqual({ kind: 'failed', reason: 'response_too_large' });
  });

  it('times out on a server that never answers', async () => {
    await expect(client.complete(callFor('hang', 50))).resolves.toEqual({ kind: 'failed', reason: 'timeout' });
  });

  it('reports malformed JSON', async () => {
    await expect(client.complete(callFor('malformed'))).resolves.toEqual({
      kind: 'failed',
      reason: 'response_malformed',
    });
  });

  it('reports a refused connection as network', async () => {
    const closed = createServer();
    await new Promise<void>((resolve) => closed.listen(0, '127.0.0.1', resolve));
    const port = portOf(closed);
    await new Promise<void>((resolve) => closed.close(() => resolve()));

    await expect(client.complete({ ...callFor('ok'), baseUrl: `http://127.0.0.1:${port}` })).resolves.toEqual({
      kind: 'failed',
      reason: 'network',
    });
  });
});
