import type { ReviewerChatCall } from '#reviewer-backend/application/ports/reviewer-chat-client.port.ts';
import { buildChatRequest } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/build-chat-request/build-chat-request.ts';
import { classifyHttpStatus } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/classify-http-status/classify-http-status.ts';
import { createOpenAiCompatibleChatClient } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/create-openai-compatible-chat-client/create-openai-compatible-chat-client.ts';
import { readChatContent } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/read-chat-content/read-chat-content.ts';
import { readLimitedBody } from '#reviewer-backend/infrastructure/openai-compatible-chat-client/read-limited-body/read-limited-body.ts';

vi.mock('#reviewer-backend/infrastructure/openai-compatible-chat-client/build-chat-request/build-chat-request.ts');
vi.mock('#reviewer-backend/infrastructure/openai-compatible-chat-client/classify-http-status/classify-http-status.ts');
vi.mock('#reviewer-backend/infrastructure/openai-compatible-chat-client/read-chat-content/read-chat-content.ts');
vi.mock('#reviewer-backend/infrastructure/openai-compatible-chat-client/read-limited-body/read-limited-body.ts');

const call: ReviewerChatCall = {
  baseUrl: 'https://secret-host.example/v1',
  apiKey: 'sk-secret',
  model: 'm',
  temperature: 0,
  prompt: 'secret prompt',
  timeoutMs: 1234,
};
const request = { url: 'https://secret-host.example/v1/chat/completions', headers: { h: 'v' }, body: '{"b":1}' };

const setup = (result: Response | Error | string, maxResponseBytes?: number) => {
  const fetchMock = vi.fn<typeof fetch>();
  if (result instanceof Response) {
    fetchMock.mockResolvedValue(result);
  } else {
    fetchMock.mockRejectedValue(result);
  }
  vi.mocked(buildChatRequest).mockReturnValue(request);
  return {
    fetchMock,
    client: createOpenAiCompatibleChatClient({
      fetch: fetchMock,
      ...(maxResponseBytes === undefined ? {} : { maxResponseBytes }),
    }),
  };
};

const cancelSpy = (response: Response) => vi.spyOn(response.body ?? new ReadableStream(), 'cancel');

describe('createOpenAiCompatibleChatClient requests and 2xx bodies', () => {
  it('posts the built request without following redirects and with a timeout signal', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const { client, fetchMock } = setup(new Response('ok'));
    vi.mocked(readLimitedBody).mockResolvedValue({ kind: 'read', text: 'ok' });
    vi.mocked(readChatContent).mockReturnValue({ kind: 'completed', content: 'c' });

    await client.complete(call);

    expect(buildChatRequest).toHaveBeenCalledWith(call);
    expect(timeout).toHaveBeenCalledWith(1234);
    expect(fetchMock).toHaveBeenCalledWith(request.url, {
      method: 'POST',
      headers: request.headers,
      body: request.body,
      redirect: 'manual',
      signal: expect.any(AbortSignal),
    });
  });

  it('returns the content read from a 2xx body, capped at 1 MiB by default', async () => {
    const response = new Response('body');
    const { client } = setup(response);
    vi.mocked(readLimitedBody).mockResolvedValue({ kind: 'read', text: 'body' });
    vi.mocked(readChatContent).mockReturnValue({ kind: 'completed', content: 'c' });

    await expect(client.complete(call)).resolves.toEqual({ kind: 'completed', content: 'c' });
    expect(readLimitedBody).toHaveBeenCalledWith(response, 1_048_576);
    expect(readChatContent).toHaveBeenCalledWith('body');
  });

  it('honors a custom response cap', async () => {
    const response = new Response('body');
    const { client } = setup(response, 64);
    vi.mocked(readLimitedBody).mockResolvedValue({ kind: 'failed', reason: 'response_too_large' });

    await expect(client.complete(call)).resolves.toEqual({ kind: 'failed', reason: 'response_too_large' });
    expect(readLimitedBody).toHaveBeenCalledWith(response, 64);
    expect(readChatContent).not.toHaveBeenCalled();
  });

  it('passes through a malformed or empty reading', async () => {
    const { client } = setup(new Response('x'));
    vi.mocked(readLimitedBody).mockResolvedValue({ kind: 'read', text: 'x' });
    vi.mocked(readChatContent).mockReturnValue({ kind: 'failed', reason: 'response_empty' });

    await expect(client.complete(call)).resolves.toEqual({ kind: 'failed', reason: 'response_empty' });
  });
});

describe('createOpenAiCompatibleChatClient refusals', () => {
  it.each([301, 302, 303, 307, 308])(
    'refuses the redirect status %d without classifying or reading it',
    async (status) => {
      const response = new Response('moved', { status, headers: { location: 'https://evil.example' } });
      const cancel = cancelSpy(response);
      const { client } = setup(response);

      await expect(client.complete(call)).resolves.toEqual({ kind: 'failed', reason: 'redirected' });
      expect(cancel).toHaveBeenCalledTimes(1);
      expect(classifyHttpStatus).not.toHaveBeenCalled();
      expect(readLimitedBody).not.toHaveBeenCalled();
    },
  );

  it('refuses an opaque redirect response', async () => {
    const response = Object.defineProperty(Response.error(), 'type', { value: 'opaqueredirect' });
    const { client } = setup(response);

    await expect(client.complete(call)).resolves.toEqual({ kind: 'failed', reason: 'redirected' });
    expect(classifyHttpStatus).not.toHaveBeenCalled();
  });

  it('classifies a non-2xx status and discards its body', async () => {
    const response = new Response('denied', { status: 401 });
    const cancel = cancelSpy(response);
    const { client } = setup(response);
    vi.mocked(classifyHttpStatus).mockReturnValue('unauthorized');

    await expect(client.complete(call)).resolves.toEqual({ kind: 'failed', reason: 'unauthorized' });
    expect(classifyHttpStatus).toHaveBeenCalledWith(401);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(readLimitedBody).not.toHaveBeenCalled();
  });

  it('classifies a non-2xx status that has no body', async () => {
    const { client } = setup(new Response(null, { status: 500 }));
    vi.mocked(classifyHttpStatus).mockReturnValue('server_error');

    await expect(client.complete(call)).resolves.toEqual({ kind: 'failed', reason: 'server_error' });
  });
});

describe('createOpenAiCompatibleChatClient failures', () => {
  it.each([
    ['TimeoutError', new DOMException('x', 'TimeoutError')],
    ['AbortError', new DOMException('x', 'AbortError')],
  ])('maps a %s from fetch to timeout', async (_name, error) => {
    const { client } = setup(error);

    await expect(client.complete(call)).resolves.toEqual({ kind: 'failed', reason: 'timeout' });
  });

  it('maps a timeout while reading the body to timeout', async () => {
    const { client } = setup(new Response('x'));
    vi.mocked(readLimitedBody).mockRejectedValue(new DOMException('x', 'TimeoutError'));

    await expect(client.complete(call)).resolves.toEqual({ kind: 'failed', reason: 'timeout' });
  });

  it.each([new TypeError('fetch failed'), new Error('boom'), 'plain string'])(
    'maps the rejection %j to network',
    async (error) => {
      const { client } = setup(error);

      await expect(client.complete(call)).resolves.toEqual({ kind: 'failed', reason: 'network' });
    },
  );

  it('maps a throwing request builder or fetch to network instead of throwing', async () => {
    const { client, fetchMock } = setup(new Response('x'));
    fetchMock.mockImplementation(() => {
      throw new RangeError('bad');
    });

    await expect(client.complete(call)).resolves.toEqual({ kind: 'failed', reason: 'network' });
  });

  it('never puts the prompt, the key, the url or the error message in the outcome', async () => {
    const { client } = setup(new Error('failed to reach https://secret-host.example with sk-secret and secret prompt'));

    const outcome = JSON.stringify(await client.complete(call));

    expect(outcome).toBe('{"kind":"failed","reason":"network"}');
  });
});
