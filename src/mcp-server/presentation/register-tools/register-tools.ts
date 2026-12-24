import type { McpServer, RegisteredTool } from '@modelcontextprotocol/server';

import { callTool } from '#mcp-server/application/call-tool/call-tool.use-case.ts';
import type { ReviewCommandRunner } from '#mcp-server/application/ports/review-command-runner.port.ts';
import type { ToolCall } from '#mcp-server/domain/tool-command/tool-command.model.ts';
import {
  ASSESS_INPUT,
  CAPABILITIES_INPUT,
  LIFECYCLE,
  NO_INPUT,
  READ_ONLY,
  REVIEW_INPUT,
  STATUS_INPUT,
} from '#mcp-server/presentation/register-tools/register-tools.constants.ts';

const invoke = async (run: ReviewCommandRunner, call: ToolCall) => ({ ...(await callTool(run, call)) });

// Returns the status tool, the one the optional view attaches to once the host shows MCP Apps.
export const registerTools = (server: McpServer, run: ReviewCommandRunner): RegisteredTool => {
  server.registerTool(
    'review',
    {
      title: 'Review verb',
      description: 'Run one review verb from its ordered tokens, exactly as a next_transition returns them.',
      inputSchema: REVIEW_INPUT,
      annotations: LIFECYCLE,
    },
    ({ command }) => invoke(run, { tool: 'review', input: { command } }),
  );
  server.registerTool(
    'review_mode_status',
    {
      title: 'Review mode status',
      description: 'Read whether review is enabled for this workspace.',
      inputSchema: NO_INPUT,
      annotations: READ_ONLY,
    },
    () => invoke(run, { tool: 'review_mode_status' }),
  );
  const reviewStatus = server.registerTool(
    'review_status',
    {
      title: 'Review status',
      description: 'Read the current review status: the phase, the pending lenses and the next step. Changes nothing.',
      inputSchema: STATUS_INPUT,
      annotations: READ_ONLY,
    },
    (input) => invoke(run, { tool: 'review_status', input }),
  );
  server.registerTool(
    'review_capabilities',
    {
      title: 'Review capabilities',
      description: 'Read what this server supports and whether a reviewer backend is configured.',
      inputSchema: CAPABILITIES_INPUT,
      annotations: READ_ONLY,
    },
    (input) => invoke(run, { tool: 'review_capabilities', input }),
  );
  server.registerTool(
    'review_assess',
    {
      title: 'Assess candidate risk',
      description:
        'Read the risk tier of the pending change and whether a review is due. Call it before reporting code changes complete.',
      inputSchema: ASSESS_INPUT,
      annotations: READ_ONLY,
    },
    (input) => invoke(run, { tool: 'review_assess', input }),
  );
  return reviewStatus;
};
