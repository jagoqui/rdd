import { type McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js';
import type { ResourceOutcome, ResourcePorts } from '#mcp-server/application/read-resource/read-resource.model.ts';
import { readResource } from '#mcp-server/application/read-resource/read-resource.use-case.ts';
import {
  DIGEST_URI,
  ORCHESTRATOR_URI,
  SCHEMA_URI_TEMPLATE,
  VERIFICATION_GATE_URI,
} from '#mcp-server/domain/resource-uri/resource-uri.constants.ts';
import { schemaResourceUri } from '#mcp-server/domain/resource-uri/resource-uri.ts';

const read = async (ports: ResourcePorts, uri: URL) => {
  const outcome: ResourceOutcome = await readResource(ports, uri.href);
  if (outcome.kind === 'unknown') {
    throw new McpError(ErrorCode.InvalidParams, 'Resource not found');
  }
  return { contents: [{ uri: outcome.uri, mimeType: outcome.mimeType, text: outcome.text }] };
};

export const registerResources = (server: McpServer, ports: ResourcePorts): void => {
  server.registerResource(
    'orchestrator-contract',
    ORCHESTRATOR_URI,
    { title: 'Review orchestration contract', mimeType: 'text/markdown' },
    (uri) => read(ports, uri),
  );
  server.registerResource(
    'verification-gate',
    VERIFICATION_GATE_URI,
    { title: 'Delegated verification gate', mimeType: 'text/markdown' },
    (uri) => read(ports, uri),
  );
  server.registerResource(
    'assets-digest',
    DIGEST_URI,
    { title: 'Published assets digest', mimeType: 'text/plain' },
    (uri) => read(ports, uri),
  );
  server.registerResource(
    'schema',
    new ResourceTemplate(SCHEMA_URI_TEMPLATE, {
      list: () => ({
        resources: ports.schemaNames.map((name) => ({
          uri: schemaResourceUri(name),
          name,
          mimeType: 'application/json',
        })),
      }),
    }),
    { title: 'Published JSON Schema', mimeType: 'application/json' },
    (uri) => read(ports, uri),
  );
};
