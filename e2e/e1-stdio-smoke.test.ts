import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

import { newRepository, sandbox } from '#__test__/compose-review.harness.ts';

afterAll(() => sandbox.cleanup());

const BUILT_BINARY = fileURLToPath(new URL('../dist/rdd-mcp.js', import.meta.url));
const UI_EXTENSION = 'io.modelcontextprotocol/ui';
const UI_MIME_TYPE = 'text/html;profile=mcp-app';
const STATUS_VIEW_URI = 'ui://rdd/status-view.html';

const connect = async (capabilities: Record<string, unknown>): Promise<Client> => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [BUILT_BINARY, '--workspace', newRepository()],
  });
  const client = new Client({ name: 'e1-stdio-client', version: '0.0.0' }, { capabilities });

  await client.connect(transport);
  return client;
};

describe.skipIf(!existsSync(BUILT_BINARY))('E1 stdio smoke over the built binary', () => {
  it('initializes, lists the five tools and answers capabilities through a real stdio pipe', async () => {
    const client = await connect({});

    try {
      const { tools } = await client.listTools();
      const capabilities = await client.callTool({ name: 'review_capabilities', arguments: {} });

      expect(client.getServerVersion()).toMatchObject({ name: 'rdd-mcp' });
      expect(tools.map(({ name }) => name).sort()).toEqual([
        'review',
        'review_assess',
        'review_capabilities',
        'review_mode_status',
        'review_status',
      ]);
      expect(capabilities).toMatchObject({
        isError: false,
        structuredContent: { schema: expect.stringMatching(/^rdd\.review-integration\.capabilities\//u) },
      });
    } finally {
      await client.close();
    }
  });

  it('offers the status view only to a host that advertises the UI extension', async () => {
    const client = await connect({ extensions: { [UI_EXTENSION]: { mimeTypes: [UI_MIME_TYPE] } } });

    try {
      const { tools } = await client.listTools();
      const linked = tools.filter(({ _meta }) => _meta?.['ui'] !== undefined).map(({ name }) => name);
      const view = await client.readResource({ uri: STATUS_VIEW_URI });

      expect(linked).toEqual(['review_status']);
      expect(view.contents[0]).toMatchObject({ uri: STATUS_VIEW_URI, mimeType: UI_MIME_TYPE });
    } finally {
      await client.close();
    }
  });

  it('keeps review_status text-only for a host without the UI extension', async () => {
    const client = await connect({});

    try {
      const { tools } = await client.listTools();
      const status = await client.callTool({ name: 'review_status', arguments: {} });

      expect(tools.some(({ _meta }) => _meta?.['ui'] !== undefined)).toBe(false);
      expect(status).toMatchObject({
        isError: true,
        structuredContent: { schema: 'rdd.review-integration.failure/v2', operation: 'review.status' },
      });
      await expect(client.readResource({ uri: STATUS_VIEW_URI })).rejects.toThrow();
    } finally {
      await client.close();
    }
  });
});
