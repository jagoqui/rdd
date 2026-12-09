import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

import {
  handles,
  listen,
} from '#http-entry/infrastructure/streamable-http-listener/__test__/streamable-http-listener.fixture.ts';

afterEach(async () => {
  await Promise.all(handles.splice(0).map((handle) => handle.close()));
});

describe('startStreamableHttp', () => {
  it('serves the same tools as stdio to a real MCP client, with no session id', async () => {
    const url = await listen();
    const client = new Client({ name: 'http-client', version: '0.0.0' });
    const transport = new StreamableHTTPClientTransport(new URL(url));
    await client.connect(transport);
    const tools = await client.listTools();
    expect(tools.tools.map((tool) => tool.name)).toContain('review');
    expect(transport.sessionId).toBeUndefined();
    await client.close();
  });

  it('answers a second client independently (no state between sessions)', async () => {
    const url = await listen();
    const names: Array<Array<string>> = [];
    for (const label of ['first', 'second']) {
      const client = new Client({ name: label, version: '0.0.0' });
      await client.connect(new StreamableHTTPClientTransport(new URL(url)));
      names.push((await client.listTools()).tools.map((tool) => tool.name));
      await client.close();
    }
    expect(names[1]).toEqual(names[0]);
  });
});
