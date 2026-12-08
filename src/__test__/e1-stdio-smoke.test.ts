import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

import { newRepository, sandbox } from '#__test__/compose-review.harness.ts';

afterAll(() => sandbox.cleanup());

const BUILT_BINARY = fileURLToPath(new URL('../../dist/rdd-mcp.js', import.meta.url));

describe.skipIf(!existsSync(BUILT_BINARY))('E1 stdio smoke over the built binary', () => {
  it('initializes, lists the four tools and answers capabilities through a real stdio pipe', async () => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [BUILT_BINARY, '--workspace', newRepository()],
    });
    const client = new Client({ name: 'e1-stdio-client', version: '0.0.0' });

    try {
      await client.connect(transport);
      const { tools } = await client.listTools();
      const capabilities = await client.callTool({ name: 'review_capabilities', arguments: {} });

      expect(client.getServerVersion()).toMatchObject({ name: 'rdd-mcp' });
      expect(tools.map(({ name }) => name).sort()).toEqual([
        'review',
        'review_assess',
        'review_capabilities',
        'review_mode_status',
      ]);
      expect(capabilities).toMatchObject({
        isError: false,
        structuredContent: { schema: expect.stringMatching(/^rdd\.review-integration\.capabilities\//u) },
      });
    } finally {
      await client.close();
    }
  });
});
