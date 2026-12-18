import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export interface StreamableHttpOptions {
  readonly host: string;
  // 0 lets the OS pick a free port; the bound one is reported back.
  readonly port: number;
  readonly bearerToken: string | undefined;
  // Hostnames (no port) answered beside the bind address, for a client that reaches the server through another name.
  readonly allowedHosts?: ReadonlyArray<string>;
  // One server per request: the entry keeps no state between sessions (RF-T2).
  readonly createServer: () => McpServer;
}

export interface StreamableHttpHandle {
  readonly port: number;
  readonly close: () => Promise<void>;
}
