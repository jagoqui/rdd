import type { ClientCapabilities } from '@modelcontextprotocol/sdk/types.js';
import type { UrlElicitingServer } from '#mcp-server/application/ports/url-eliciting-server.port.ts';
import { createUrlConnectionElicitor } from '#mcp-server/infrastructure/url-connection-elicitor/url-connection-elicitor.adapter.ts';

const REQUEST = { elicitationId: 'e1', message: 'Connect', url: 'http://127.0.0.1:1/connect/t' };

const serverOf = (
  elicitation: ClientCapabilities['elicitation'],
  { elicitInput = vi.fn(), notify = vi.fn(async () => undefined) } = {},
) => {
  const createElicitationCompletionNotifier = vi.fn(() => notify);
  return {
    notify,
    elicitInput,
    createElicitationCompletionNotifier,
    server: {
      getClientCapabilities: () => (elicitation === undefined ? {} : { elicitation }),
      elicitInput,
      createElicitationCompletionNotifier,
    } satisfies UrlElicitingServer,
  };
};

describe('createUrlConnectionElicitor', () => {
  it.each([
    ['url mode', { url: {} }, true],
    ['url and form mode', { form: {}, url: {} }, true],
    ['form mode only', { form: {} }, false],
    ['an empty elicitation capability', {}, false],
    ['no elicitation', undefined, false],
  ])('supports it for a client with %s: %j', (_name, elicitation, expected) => {
    expect(createUrlConnectionElicitor(() => serverOf(elicitation).server).supported()).toBe(expected);
  });

  it('is not supported, asks nothing and completes nothing before the server exists', async () => {
    const elicitor = createUrlConnectionElicitor(() => undefined);

    expect(elicitor.supported()).toBe(false);
    await expect(elicitor.request(REQUEST)).resolves.toBe(false);
    await expect(elicitor.complete('e1')).resolves.toBeUndefined();
  });

  it('asks a url-mode elicitation that carries only the link and reports an accept', async () => {
    const { server, elicitInput } = serverOf(
      { url: {} },
      { elicitInput: vi.fn().mockResolvedValue({ action: 'accept' }) },
    );

    await expect(createUrlConnectionElicitor(() => server).request(REQUEST)).resolves.toBe(true);

    expect(elicitInput).toHaveBeenCalledExactlyOnceWith({
      mode: 'url',
      message: 'Connect',
      elicitationId: 'e1',
      url: 'http://127.0.0.1:1/connect/t',
    });
  });

  it.each([{ action: 'decline' }, { action: 'cancel' }])('reports %j as not accepted', async (result) => {
    const { server } = serverOf({ url: {} }, { elicitInput: vi.fn().mockResolvedValue(result) });

    await expect(createUrlConnectionElicitor(() => server).request(REQUEST)).resolves.toBe(false);
  });

  it('reports a client that fails the request as not accepted', async () => {
    const { server } = serverOf({ url: {} }, { elicitInput: vi.fn().mockRejectedValue(new Error('closed')) });

    await expect(createUrlConnectionElicitor(() => server).request(REQUEST)).resolves.toBe(false);
  });

  it('sends the completion notification for the elicitation id', async () => {
    const { server, notify, createElicitationCompletionNotifier } = serverOf({ url: {} });

    await createUrlConnectionElicitor(() => server).complete('e1');

    expect(createElicitationCompletionNotifier).toHaveBeenCalledExactlyOnceWith('e1');
    expect(notify).toHaveBeenCalledOnce();
  });

  it('swallows a failing completion notification', async () => {
    const { server } = serverOf({ url: {} }, { notify: vi.fn().mockRejectedValue(new Error('closed')) });

    await expect(createUrlConnectionElicitor(() => server).complete('e1')).resolves.toBeUndefined();
  });
});
