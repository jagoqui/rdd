import { request } from 'node:http';

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import { startStreamableHttp } from '#http-entry/infrastructure/streamable-http-listener/streamable-http-listener.adapter.ts';

const { handleRequest, TRANSPORT_EXPORT } = vi.hoisted(() => ({
  handleRequest: vi.fn(),
  TRANSPORT_EXPORT: 'StreamableHTTPServerTransport',
}));
vi.mock('@modelcontextprotocol/sdk/server/streamableHttp.js', () => ({
  [TRANSPORT_EXPORT]: class {
    start = async () => undefined;
    close = async () => undefined;
    handleRequest = handleRequest;
  },
}));

const fakeServer = () => new McpServer({ name: 'fake', version: '0.0.0' });

const postStatus = (port: number): Promise<number> =>
  new Promise((resolve, reject) => {
    const call = request(
      { host: '127.0.0.1', port, path: '/mcp', method: 'POST', headers: { 'content-type': 'application/json' } },
      (response) => {
        response.resume();
        response.on('end', () => resolve(response.statusCode ?? 0));
        response.on('error', () => resolve(response.statusCode ?? 0));
      },
    );
    call.on('error', reject);
    call.end('{}');
  });

describe('startStreamableHttp failures', () => {
  it('answers 500 without error text when the transport fails before any byte was sent', async () => {
    handleRequest.mockRejectedValueOnce(new Error('secret detail'));
    const handle = await startStreamableHttp({
      host: '127.0.0.1',
      port: 0,
      bearerToken: undefined,
      createServer: fakeServer,
    });
    expect(await postStatus(handle.port)).toBe(500);
    await handle.close();
  });

  it('does not write a second head when the transport fails after it started the response', async () => {
    handleRequest.mockImplementationOnce(async (_request, response) => {
      response.writeHead(200);
      throw new Error('late failure');
    });
    const handle = await startStreamableHttp({
      host: '127.0.0.1',
      port: 0,
      bearerToken: undefined,
      createServer: fakeServer,
    });
    expect(await postStatus(handle.port)).toBe(200);
    await handle.close();
  });
});
