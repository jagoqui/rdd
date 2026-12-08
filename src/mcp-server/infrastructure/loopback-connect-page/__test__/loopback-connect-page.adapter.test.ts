import {
  closeOpenedPages,
  form,
  page,
  SECRET,
  send,
  TOKEN,
} from '#mcp-server/infrastructure/loopback-connect-page/__test__/loopback-connect-page.harness.ts';

afterEach(closeOpenedPages);

describe('createLoopbackConnectPage: the link', () => {
  it('lives on loopback with a random port and the single-use token in the path, and closes after five minutes', async () => {
    const { connect, timers } = page();

    const { url } = await connect();

    expect(url).toMatch(new RegExp(`^http://127\\.0\\.0\\.1:[1-9][0-9]*/connect/${TOKEN}$`));
    expect(timers.map(({ delayMs }) => delayMs)).toEqual([300_000]);
  });

  it('opens the page lazily and reuses the same link while it is open', async () => {
    const { connect, timers } = page();

    const first = await connect();
    const second = await connect();

    expect(second).toBe(first);
    expect(timers).toHaveLength(1);
  });
});

describe('createLoopbackConnectPage: GET', () => {
  it('renders a password form that posts to the same path, under strict headers, without any key', async () => {
    const { connect, store } = page();
    const { url } = await connect();

    const reply = await send(url);

    expect(reply.status).toBe(200);
    expect(reply.text).toContain('type="password"');
    expect(reply.text).toContain(`action="/connect/${TOKEN}"`);
    expect(reply.text).toContain('method="post"');
    expect(reply.headers).toMatchObject({
      'content-security-policy': "default-src 'none'; form-action 'self'; style-src 'unsafe-inline'",
      'referrer-policy': 'no-referrer',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    });
    expect(store.save).not.toHaveBeenCalled();
  });

  it('ignores a query string on the valid path', async () => {
    const { connect } = page();
    const { url } = await connect();

    await expect(send(url, { path: `/connect/${TOKEN}?x=1` })).resolves.toMatchObject({ status: 200 });
  });

  it.each(['GET', 'POST'])('answers 404 to a %s with a wrong token and stores nothing', async (method) => {
    const { connect, store } = page();
    const { url } = await connect();

    const reply = await send(url, { method, path: '/connect/wrong-token', body: form(SECRET) });

    expect(reply.status).toBe(404);
    expect(reply.text).not.toContain(SECRET);
    expect(store.save).not.toHaveBeenCalled();
  });

  it.each(['GET', 'POST'])(
    'answers 403 to a %s whose Host is not its own 127.0.0.1 address (DNS rebinding)',
    async (method) => {
      const { connect, store } = page();
      const { url } = await connect();

      const reply = await send(url, { method, host: 'attacker.example', body: form(SECRET) });

      expect(reply.status).toBe(403);
      expect(reply.text).not.toContain(SECRET);
      expect(store.save).not.toHaveBeenCalled();
    },
  );

  it('answers 405 to any other method', async () => {
    const { connect } = page();
    const { url } = await connect();

    await expect(send(url, { method: 'PUT' })).resolves.toMatchObject({ status: 405 });
  });
});

describe('createLoopbackConnectPage: the lifetime', () => {
  it('closes without a key when the five minutes pass', async () => {
    const { connect, timers, store } = page();
    const link = await connect();

    timers[0]?.task();

    await expect(link.saved).resolves.toBe(false);
    await expect(send(link.url)).rejects.toMatchObject({ code: 'ECONNREFUSED' });
    expect(store.save).not.toHaveBeenCalled();
  });
});
