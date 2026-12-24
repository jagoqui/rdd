import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
  PostMessageTransport,
} from '@modelcontextprotocol/ext-apps/app-with-deps';

import { renderStatusView } from '#mcp-server/domain/status-view/render-status-view/render-status-view.ts';
import { toStatusView } from '#mcp-server/domain/status-view/to-status-view/to-status-view.ts';

const root = document.querySelector('#root');
const show = (result: unknown): void => {
  if (root !== null) {
    root.innerHTML = renderStatusView(toStatusView(result));
  }
};

show(undefined);

// A read-only view: it renders the result of the status tool and never calls the server back.
const app = new App({ name: 'rdd-status-view', version: '1.0.0' });

app.ontoolresult = (result) => {
  show(result.structuredContent);
};

app.onhostcontextchanged = (context) => {
  if (context.theme !== undefined) {
    applyDocumentTheme(context.theme);
  }
  if (context.styles?.variables !== undefined) {
    applyHostStyleVariables(context.styles.variables);
  }
  if (context.styles?.css?.fonts !== undefined) {
    applyHostFonts(context.styles.css.fonts);
  }
  if (context.safeAreaInsets !== undefined) {
    const { top, right, bottom, left } = context.safeAreaInsets;
    document.body.style.padding = `${String(top)}px ${String(right)}px ${String(bottom)}px ${String(left)}px`;
  }
};

await app.connect(new PostMessageTransport(window.parent, window.parent));
