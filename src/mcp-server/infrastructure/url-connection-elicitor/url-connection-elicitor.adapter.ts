import type { UrlConnectionElicitor } from '#mcp-server/application/ports/url-connection-elicitor.port.ts';
import type { UrlElicitingServer } from '#mcp-server/application/ports/url-eliciting-server.port.ts';

export const createUrlConnectionElicitor = (serverOf: () => UrlElicitingServer | undefined): UrlConnectionElicitor => ({
  supported: () => serverOf()?.getClientCapabilities()?.elicitation?.url !== undefined,
  request: async ({ elicitationId, message, url }) => {
    try {
      const result = await serverOf()?.elicitInput({ mode: 'url', message, elicitationId, url });
      return result?.action === 'accept';
    } catch {
      return false;
    }
  },
  complete: async (elicitationId) => {
    try {
      await serverOf()?.createElicitationCompletionNotifier(elicitationId)();
    } catch {
      // The client may have closed; the key is saved either way.
    }
  },
});
