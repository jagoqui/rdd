import {
  handles,
  listen,
  postAs,
} from '#http-entry/infrastructure/streamable-http-listener/__test__/streamable-http-listener.fixture.ts';

afterEach(async () => {
  await Promise.all(handles.splice(0).map((handle) => handle.close()));
});

describe('startStreamableHttp allowed hosts', () => {
  it('refuses a Host the server was not told about, as before', async () => {
    const url = await listen();
    expect(await postAs(url, 'rdd.example.test')).toBe(403);
  });

  it('answers a Host named in allowedHosts, ignoring the port in the header', async () => {
    const url = await listen(undefined, ['rdd.example.test']);
    expect(await postAs(url, 'rdd.example.test:8080')).toBe(400); // past the guard, the body is not JSON
  });

  it('still answers the bind address and loopback names beside the extra hosts', async () => {
    const url = await listen(undefined, ['rdd.example.test']);
    expect(await postAs(url, 'localhost')).toBe(400);
    expect(await postAs(url, '127.0.0.1')).toBe(400);
  });

  it('refuses a Host that is neither bound nor allowed', async () => {
    const url = await listen(undefined, ['rdd.example.test']);
    expect(await postAs(url, 'evil.example')).toBe(403);
  });

  it('accepts an Origin from an allowed host and refuses a foreign one', async () => {
    const url = await listen(undefined, ['rdd.example.test']);
    expect(await postAs(url, 'rdd.example.test', { origin: 'https://rdd.example.test' })).toBe(400);
    expect(await postAs(url, 'rdd.example.test', { origin: 'https://evil.example' })).toBe(403);
  });

  it('still demands the bearer token on an allowed host', async () => {
    const url = await listen('secret-token', ['rdd.example.test']);
    expect(await postAs(url, 'rdd.example.test')).toBe(401);
  });
});
