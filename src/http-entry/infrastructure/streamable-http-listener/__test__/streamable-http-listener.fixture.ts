import { request as httpRequest } from 'node:http';

import { sandbox } from '#__test__/compose-review.harness.ts';
import { createReviewServer } from '#compose-server.ts';
import { startStreamableHttp } from '#http-entry/infrastructure/streamable-http-listener/streamable-http-listener.adapter.ts';
import type { StreamableHttpHandle } from '#http-entry/infrastructure/streamable-http-listener/streamable-http-listener.model.ts';

const NO_KEYCHAIN = { run: async () => ({ kind: 'not_started' as const }) };

export const serverFor = (workspace: string) =>
  createReviewServer({
    workspace,
    env: {},
    homeDir: sandbox.makeTempDir('rdd-home-'),
    platform: 'linux',
    commandRunner: NO_KEYCHAIN,
    fetch: vi.fn().mockRejectedValue(new TypeError('no network in this test')),
    packageName: 'rdd-mcp',
    packageVersion: '1.2.3',
    entryFile: undefined,
  });

export const handles: Array<StreamableHttpHandle> = [];
export const listen = async (bearerToken?: string, allowedHosts?: ReadonlyArray<string>) => {
  const workspace = sandbox.makeTempDir('rdd-ws-');
  const handle = await startStreamableHttp({
    host: '127.0.0.1',
    port: 0,
    bearerToken,
    ...(allowedHosts === undefined ? {} : { allowedHosts }),
    createServer: () => serverFor(workspace),
  });
  handles.push(handle);
  return `http://127.0.0.1:${handle.port}/mcp`;
};

export const post = (url: string, body: string, headers: Record<string, string> = {}) =>
  fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers },
    body,
  });

// `fetch` forbids overriding Host, so a request that names another host has to go through node:http.
export const postAs = (url: string, hostHeader: string, headers: Record<string, string> = {}) =>
  new Promise<number>((resolve, reject) => {
    const target = new URL(url);
    const request = httpRequest(
      {
        host: target.hostname,
        port: target.port,
        path: target.pathname,
        method: 'POST',
        headers: { 'content-type': 'application/json', host: hostHeader, ...headers },
      },
      (response) => {
        response.resume();
        resolve(response.statusCode ?? 0);
      },
    );
    request.once('error', reject);
    request.end('{nope');
  });
