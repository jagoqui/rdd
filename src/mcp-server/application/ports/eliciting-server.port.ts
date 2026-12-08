import type { Server } from '@modelcontextprotocol/sdk/server/index.js';

// The two things the consent form needs from the SDK server: what the client declared, and the form request itself.
export type ElicitingServer = Pick<Server, 'getClientCapabilities' | 'elicitInput'>;
