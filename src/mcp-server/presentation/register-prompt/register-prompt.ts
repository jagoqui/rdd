import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import { ORCHESTRATOR_PROMPT } from '#mcp-server/domain/resource-uri/resource-uri.constants.ts';

export const registerPrompt = (server: McpServer, orchestratorText: string): void => {
  server.registerPrompt(
    ORCHESTRATOR_PROMPT,
    { title: 'Review orchestrator', description: 'The review orchestration contract, the same text as its resource.' },
    () => ({ messages: [{ role: 'user', content: { type: 'text', text: orchestratorText } }] }),
  );
};
