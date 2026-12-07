import type { CommandOutcome, ToolResult } from '#mcp-server/domain/tool-result/tool-result.model.ts';

export const toToolResult = ({ isError, body }: CommandOutcome): ToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(body) }],
  structuredContent: Object.fromEntries(Object.entries(body)),
  isError,
});
