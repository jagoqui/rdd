import { connectReviewer } from '#mcp-server/application/connect-reviewer/connect-reviewer.use-case.ts';
import type { ConnectLink } from '#mcp-server/application/ports/reviewer-connection.port.ts';
import type { UrlConnectionElicitor } from '#mcp-server/application/ports/url-connection-elicitor.port.ts';

const URL_OF_PAGE = 'http://127.0.0.1:5000/connect/tok';

const missing = {
  action: 'stop',
  reason_code: 'reviewer_backend_unavailable',
  stop: { description: 'd', reason: 'reviewer_credential_missing' },
};

const linkOf = (): { link: ConnectLink; save: (wasSaved: boolean) => void } => {
  let save: (wasSaved: boolean) => void = () => undefined;
  const saved = new Promise<boolean>((resolve) => {
    save = resolve;
  });
  return { link: { url: URL_OF_PAGE, saved }, save };
};

const elicitorOf = (overrides: Partial<UrlConnectionElicitor> = {}): UrlConnectionElicitor => ({
  supported: vi.fn(() => false),
  request: vi.fn(async () => true),
  complete: vi.fn(async () => undefined),
  ...overrides,
});

const setup = ({
  body = missing,
  isError = true,
  elicitor = elicitorOf(),
  connect,
}: {
  body?: object;
  isError?: boolean;
  elicitor?: UrlConnectionElicitor;
  connect?: () => Promise<ConnectLink>;
} = {}) => {
  const { link, save } = linkOf();
  const run = vi.fn(async () => ({ isError, body }));
  const open = vi.fn(connect ?? (async () => link));
  const runner = connectReviewer({ run, connect: open, urlElicitor: elicitor, newElicitationId: () => 'elic-1' });
  return { run, open, runner, save, elicitor };
};

describe('connectReviewer', () => {
  it('adds the link to the missing-credential stop and keeps the outcome flag', async () => {
    const { runner, run, open } = setup();

    const outcome = await runner(['start']);

    expect(run).toHaveBeenCalledExactlyOnceWith(['start']);
    expect(open).toHaveBeenCalledOnce();
    expect(outcome).toEqual({
      isError: true,
      body: { ...missing, stop: { ...missing.stop, connect_url: URL_OF_PAGE } },
    });
  });

  it.each([
    ['a created review', { action: 'created' }],
    ['another stop', { action: 'stop', reason_code: 'rdd_disabled', stop: { description: 'd' } }],
    ['another backend problem', { ...missing, stop: { reason: 'reviewer_model_missing' } }],
  ])('leaves %s untouched and opens no page', async (_name, body) => {
    const { runner, open, elicitor } = setup({ body });

    await expect(runner(['start'])).resolves.toEqual({ isError: true, body });

    expect(open).not.toHaveBeenCalled();
    expect(elicitor.supported).not.toHaveBeenCalled();
  });

  it('leaves the stop as it was when the page cannot be opened', async () => {
    const { runner } = setup({
      connect: async () => {
        throw new Error('EADDRINUSE');
      },
    });

    await expect(runner(['start'])).resolves.toEqual({ isError: true, body: missing });
  });
});

describe('connectReviewer with URL-mode elicitation', () => {
  it('asks no URL elicitation of a client that did not declare the mode, and still gives the link', async () => {
    const { runner, elicitor } = setup();

    await runner(['start']);

    expect(elicitor.request).not.toHaveBeenCalled();
  });

  it('also asks a URL elicitation with the link when the client declared the mode, then completes it after the save', async () => {
    const elicitor = elicitorOf({ supported: vi.fn(() => true) });
    const { runner, save } = setup({ elicitor });

    const outcome = await runner(['start']);

    expect(elicitor.request).toHaveBeenCalledExactlyOnceWith({
      elicitationId: 'elic-1',
      message: expect.stringContaining('never passes through the chat'),
      url: URL_OF_PAGE,
    });
    expect(outcome.body).toMatchObject({ stop: { connect_url: URL_OF_PAGE } });
    expect(elicitor.complete).not.toHaveBeenCalled();
    save(true);
    await vi.waitFor(() => expect(elicitor.complete).toHaveBeenCalledExactlyOnceWith('elic-1'));
  });

  it('returns the stop without waiting for a client that never answers the URL elicitation', async () => {
    const elicitor = elicitorOf({
      supported: vi.fn(() => true),
      request: vi.fn(() => new Promise<boolean>(() => undefined)),
    });
    const { runner } = setup({ elicitor });

    const outcome = await runner(['start']);

    expect(outcome.body).toMatchObject({ stop: { connect_url: URL_OF_PAGE } });
  });

  it('sends no completion when the page closed without a key', async () => {
    const elicitor = elicitorOf({ supported: vi.fn(() => true) });
    const { runner, save } = setup({ elicitor });
    await runner(['start']);

    save(false);
    await Promise.resolve();

    expect(elicitor.complete).not.toHaveBeenCalled();
  });

  it('keeps the link in the stop, and sends no completion, when the client refuses or fails the elicitation', async () => {
    const elicitor = elicitorOf({ supported: vi.fn(() => true), request: vi.fn(async () => false) });
    const { runner, save } = setup({ elicitor });

    const outcome = await runner(['start']);
    save(true);
    await Promise.resolve();

    expect(outcome.body).toMatchObject({ stop: { connect_url: URL_OF_PAGE } });
    expect(elicitor.complete).not.toHaveBeenCalled();
  });
});
