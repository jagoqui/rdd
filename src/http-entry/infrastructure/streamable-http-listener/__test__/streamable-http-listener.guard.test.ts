import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

import {
  handles,
  listen,
  post,
  serverFor,
} from '#http-entry/infrastructure/streamable-http-listener/__test__/streamable-http-listener.fixture.ts';
import { startStreamableHttp } from '#http-entry/infrastructure/streamable-http-listener/streamable-http-listener.adapter.ts';

afterEach(async () => {
  await Promise.all(handles.splice(0).map((handle) => handle.close()));
});

describe('startStreamableHttp guard', () => {
  it.each([
    ['GET', 405],
    ['DELETE', 405],
  ])('refuses %s with %i, there is no session stream', async (method, status) => {
    const url = await listen();
    const response = await fetch(url, { method });
    expect(response.status).toBe(status);
    expect(response.headers.get('allow')).toBe('POST');
  });

  it('answers 404 outside /mcp', async () => {
    const url = await listen();
    expect((await post(url.replace('/mcp', '/other'), '{}')).status).toBe(404);
  });

  it('refuses a foreign Origin before reading the body', async () => {
    const url = await listen();
    expect((await post(url, '{}', { origin: 'https://evil.example' })).status).toBe(403);
  });

  it('answers 400 for a body that is not JSON', async () => {
    const url = await listen();
    expect((await post(url, '{nope')).status).toBe(400);
  });

  it('answers 413 for a body over the limit', async () => {
    const url = await listen();
    const response = await post(url, JSON.stringify({ pad: 'x'.repeat(4 * 1024 * 1024 + 1) }));
    expect(response.status).toBe(413);
  });

  it('requires the bearer token when one is configured', async () => {
    const url = await listen('secret-token');
    expect((await post(url, '{}')).status).toBe(401);
    const client = new Client({ name: 'http-client', version: '0.0.0' });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(url), {
        requestInit: { headers: { authorization: 'Bearer secret-token' } },
      }),
    );
    expect((await client.listTools()).tools.length).toBeGreaterThan(0);
    await client.close();
  });

  it('refuses to bind a non-loopback host without a token', async () => {
    await expect(
      startStreamableHttp({ host: '0.0.0.0', port: 0, bearerToken: undefined, createServer: () => serverFor('/') }),
    ).rejects.toThrow('bearer token');
  });

  it('rejects when the port is already taken', async () => {
    const url = await listen();
    const port = Number(new URL(url).port);
    await expect(
      startStreamableHttp({ host: '127.0.0.1', port, bearerToken: undefined, createServer: () => serverFor('/') }),
    ).rejects.toThrow();
  });
});
