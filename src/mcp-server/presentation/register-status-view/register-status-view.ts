import {
  getUiCapability,
  RESOURCE_MIME_TYPE,
  RESOURCE_URI_META_KEY,
  registerAppResource,
} from '@modelcontextprotocol/ext-apps/server';
import type { McpServer, RegisteredTool } from '@modelcontextprotocol/server';

import { STATUS_VIEW_URI } from '#mcp-server/domain/status-view/status-view.constants.ts';

// A host that does not show MCP Apps never sees the view: no resource, no `_meta.ui`, the same tool and the same text.
// The capability is only known once the client has initialized, so the link is made then. Over stateless HTTP that
// never happens (each request builds its own server), which is the intended text-only behavior.
export const registerStatusView = (server: McpServer, reviewStatus: RegisteredTool, html: string): void => {
  server.server.oninitialized = () => {
    const advertised = getUiCapability(server.server.getClientCapabilities())?.mimeTypes ?? [];
    if (!advertised.includes(RESOURCE_MIME_TYPE)) {
      return;
    }
    registerAppResource(
      server,
      'review-status-view',
      STATUS_VIEW_URI,
      { title: 'Review status view', description: 'Read-only view of the review status.' },
      (uri) => ({
        contents: [
          {
            uri: uri.href,
            mimeType: RESOURCE_MIME_TYPE,
            text: html,
            // The view only talks to its host: no network, no nested frames.
            _meta: { ui: { csp: { connectDomains: [], resourceDomains: [], frameDomains: [] }, prefersBorder: true } },
          },
        ],
      }),
    );
    reviewStatus.update({
      _meta: { ui: { resourceUri: STATUS_VIEW_URI }, [RESOURCE_URI_META_KEY]: STATUS_VIEW_URI },
    });
  };
};
