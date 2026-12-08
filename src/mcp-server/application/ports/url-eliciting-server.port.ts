import type { Server } from '@modelcontextprotocol/sdk/server/index.js';

// What the URL-mode connection needs from the SDK server: what the client declared, the request, and its completion.
export type UrlElicitingServer = Pick<
  Server,
  'getClientCapabilities' | 'elicitInput' | 'createElicitationCompletionNotifier'
>;
