import { connect as netConnect } from 'node:net';
import {
  closeOpenedPages,
  dropMidBody,
  form,
  page,
  SECRET,
  send,
  TOKEN,
} from '#mcp-server/infrastructure/loopback-connect-page/__test__/loopback-connect-page.harness.ts';

afterEach(closeOpenedPages);

// Sends a complete POST and drops the socket 10 ms later, before a slow store can answer.
const abortAfterSending = (port: number, pathname: string, body: string): Promise<void> =>
  new Promise((resolve) => {
    const socket = netConnect(port, '127.0.0.1', () => {
      socket.write(
        `POST ${pathname} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nContent-Type: application/x-www-form-urlencoded\r\nContent-Length: ${body.length}\r\n\r\n${body}`,
      );
      setTimeout(() => socket.destroy(), 10).unref();
    });
    socket.on('close', () => resolve());
  });

describe('createLoopbackConnectPage: POST', () => {
  it('stores the key through the store, answers a static success page without the key, then closes', async () => {
    const { connect, store, timers } = page();
    const link = await connect();
    const writes: Array<string> = [];
    for (const stream of [process.stdout, process.stderr]) {
      vi.spyOn(stream, 'write').mockImplementation((chunk) => {
        writes.push(String(chunk));
        return true;
      });
    }
    const logs = [vi.spyOn(console, 'log'), vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];

    const reply = await send(link.url, { method: 'POST', body: form(`  ${SECRET} `) });

    expect(reply.status).toBe(200);
    expect(reply.text).toContain('Reviewer connected');
    expect(JSON.stringify(reply)).not.toContain(SECRET);
    expect(reply.headers).toMatchObject({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
    expect(store.save).toHaveBeenCalledExactlyOnceWith(SECRET);
    await expect(link.saved).resolves.toBe(true);
    expect(timers[0]?.cancel).toHaveBeenCalledOnce();
    expect(JSON.stringify([writes, logs.map((log) => log.mock.calls)])).not.toContain(SECRET);
  });

  it('refuses a second use of the token: the page is gone after the save', async () => {
    const { connect, store } = page();
    const link = await connect();
    await send(link.url, { method: 'POST', body: form(SECRET) });
    await link.saved;

    await expect(send(link.url, { method: 'POST', body: form('sk-second') })).rejects.toMatchObject({
      code: 'ECONNREFUSED',
    });

    expect(store.save).toHaveBeenCalledOnce();
  });

  it('closes after the store accepted the key even when the client aborts its socket before the reply', async () => {
    const { connect, store } = page(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
      return { kind: 'saved' };
    });
    const link = await connect();
    const { port, pathname } = new URL(link.url);
    const body = form(SECRET);
    await abortAfterSending(Number(port), pathname, body);

    await expect(link.saved).resolves.toBe(true);
    await expect(send(link.url, { method: 'POST', body: form('sk-second') })).rejects.toMatchObject({
      code: 'ECONNREFUSED',
    });
    expect(store.save).toHaveBeenCalledExactlyOnceWith(SECRET);
  });

  it('opens a new page with a new port after the previous one closed', async () => {
    const { connect } = page();
    const first = await connect();
    await send(first.url, { method: 'POST', body: form(SECRET) });
    await first.saved;

    const second = await connect();

    expect(second).not.toBe(first);
    await expect(send(second.url)).resolves.toMatchObject({ status: 200 });
  });
});

describe('createLoopbackConnectPage: POST that is refused', () => {
  it.each([
    ['an oversized body', 'x'.repeat(20 * 1024)],
    ['an oversized body that carries the key', `${form(SECRET)}&pad=${'x'.repeat(20 * 1024)}`],
  ])('answers 413 to %s and stores nothing', async (_name, body) => {
    const { connect, store } = page();
    const { url } = await connect();

    const reply = await send(url, { method: 'POST', body });

    expect(reply.status).toBe(413);
    expect(reply.text).not.toContain(SECRET);
    expect(store.save).not.toHaveBeenCalled();
  });

  it.each([
    ['no key field', 'other=1'],
    ['a blank key', form('   ')],
  ])('answers 400 to %s and stores nothing', async (_name, body) => {
    const { connect, store } = page();
    const { url } = await connect();

    await expect(send(url, { method: 'POST', body })).resolves.toMatchObject({ status: 400 });

    expect(store.save).not.toHaveBeenCalled();
  });

  it('stores nothing when the client drops the connection mid-body', async () => {
    const { connect, store } = page();
    const { url } = await connect();

    await dropMidBody(url, `/connect/${TOKEN}`);

    expect(store.save).not.toHaveBeenCalled();
    await expect(send(url)).resolves.toMatchObject({ status: 200 });
  });
});

describe('createLoopbackConnectPage: POST when the key cannot be saved', () => {
  it.each([
    ['unsupported_platform', 503, 'RDD_REVIEWER_API_KEY'],
    ['keychain_unavailable', 503, 'keychain could not be reached'],
    ['secret_not_storable', 422, 'cannot be stored'],
  ] as const)('says so and stays open when the store fails with %s', async (reason, status, text) => {
    const { connect } = page(async () => ({ kind: 'failed', reason }));
    const link = await connect();

    const reply = await send(link.url, { method: 'POST', body: form(SECRET) });

    expect(reply.status).toBe(status);
    expect(reply.text).toContain(text);
    expect(reply.text).toContain('nothing was stored');
    expect(reply.text).not.toContain(SECRET);
    await expect(send(link.url)).resolves.toMatchObject({ status: 200 });
  });

  it('answers a generic 500, without the key, when the store throws, and stays open', async () => {
    const { connect } = page(async (secret) => {
      throw new Error(`boom ${secret}`);
    });
    const link = await connect();

    const reply = await send(link.url, { method: 'POST', body: form(SECRET) });

    expect(reply.status).toBe(500);
    expect(reply.text).not.toContain(SECRET);
    expect(reply.text).not.toContain('boom');
    await expect(send(link.url)).resolves.toMatchObject({ status: 200 });
  });

  it('answers 409 to a second post while the first one is still being saved', async () => {
    let release: () => void = () => undefined;
    const { connect, store } = page(
      () =>
        new Promise((resolve) => {
          release = () => resolve({ kind: 'saved' });
        }),
    );
    const link = await connect();
    const first = send(link.url, { method: 'POST', body: form(SECRET) });
    await vi.waitFor(() => expect(store.save).toHaveBeenCalledOnce());

    await expect(send(link.url, { method: 'POST', body: form('sk-other') })).resolves.toMatchObject({ status: 409 });
    release();

    await expect(first).resolves.toMatchObject({ status: 200 });
    expect(store.save).toHaveBeenCalledOnce();
  });
});
