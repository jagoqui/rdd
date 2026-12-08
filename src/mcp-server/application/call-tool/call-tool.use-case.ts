import type { ReviewCommandRunner } from '#mcp-server/application/ports/review-command-runner.port.ts';
import { toToolCommand } from '#mcp-server/domain/tool-command/to-tool-command/to-tool-command.ts';
import type { ToolCall } from '#mcp-server/domain/tool-command/tool-command.model.ts';
import { toToolResult } from '#mcp-server/domain/tool-result/to-tool-result/to-tool-result.ts';
import type { ToolResult } from '#mcp-server/domain/tool-result/tool-result.model.ts';

export const callTool = async (run: ReviewCommandRunner, call: ToolCall): Promise<ToolResult> =>
  toToolResult(await run(toToolCommand(call)));
