import { McpServer } from '@modelcontextprotocol/server';

import { SERVER_INSTRUCTIONS } from '#mcp-server/domain/server-instructions/server-instructions.constants.ts';
import type { McpServerDeps } from '#mcp-server/presentation/create-mcp-server/create-mcp-server.model.ts';
import { registerPrompt } from '#mcp-server/presentation/register-prompt/register-prompt.ts';
import { registerResources } from '#mcp-server/presentation/register-resources/register-resources.ts';
import { registerStatusView } from '#mcp-server/presentation/register-status-view/register-status-view.ts';
import { registerTools } from '#mcp-server/presentation/register-tools/register-tools.ts';

export const createMcpServer = ({
  name,
  version,
  run,
  schemaNames,
  contract,
  statusViewHtml,
}: McpServerDeps): McpServer => {
  const server = new McpServer({ name, version }, { instructions: SERVER_INSTRUCTIONS });
  const reviewStatus = registerTools(server, run);
  if (statusViewHtml !== undefined) {
    registerStatusView(server, reviewStatus, statusViewHtml);
  }
  registerResources(server, { run, schemaNames, contract });
  registerPrompt(server, contract.orchestrator);
  return server;
};
