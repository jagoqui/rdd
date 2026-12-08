import type { IncomingMessage, ServerResponse } from 'node:http';

import {
  FAILURE_MESSAGES,
  KEY_FIELD,
  LOOPBACK_ADDRESS,
  MAX_BODY_BYTES,
  SECURITY_HEADERS,
} from '#mcp-server/infrastructure/loopback-connect-page/loopback-connect-page.constants.ts';
import type { ConnectRequestContext } from '#mcp-server/infrastructure/loopback-connect-page/loopback-connect-page.model.ts';
import { readLimitedText } from '#mcp-server/infrastructure/loopback-connect-page/read-limited-text.ts';
import {
  renderFormPage,
  renderMessagePage,
} from '#mcp-server/infrastructure/loopback-connect-page/render-connect-page.ts';

const respond = (response: ServerResponse, status: number, html: string, then?: () => void): void => {
  response.writeHead(status, SECURITY_HEADERS);
  response.end(html, then);
};

export const refuse = (response: ServerResponse, status: number, message: string): void =>
  respond(response, status, renderMessagePage('Not available', message));

// Reads the posted key and hands it to the store; the key is never echoed, logged or put in an error.
const saveKey = async (
  { store, onSaved }: ConnectRequestContext,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<boolean> => {
  const body = await readLimitedText(request, MAX_BODY_BYTES);
  if (body === undefined) {
    respond(response, 413, renderMessagePage('Too large', 'The request is too large; nothing was stored.'), () =>
      request.destroy(),
    );
    return false;
  }
  const key = new URLSearchParams(body).get(KEY_FIELD)?.trim() ?? '';
  if (key === '') {
    refuse(response, 400, 'No key was given; nothing was stored.');
    return false;
  }
  const outcome = await store.save(key);
  if (outcome.kind === 'failed') {
    refuse(response, outcome.reason === 'secret_not_storable' ? 422 : 503, FAILURE_MESSAGES[outcome.reason]);
    return false;
  }
  // The page closes because the store accepted the key, not because the reply reached the browser: a client that
  // aborts its socket must not leave the token usable.
  response.once('close', onSaved);
  respond(
    response,
    200,
    renderMessagePage('Reviewer connected', 'The key is stored. You can close this tab and go back to your agent.'),
  );
  if (response.destroyed) {
    onSaved();
  }
  return true;
};

// One request handler per page. Only its own loopback host name and its own token path are answered.
export const createConnectRequestHandler = (context: ConnectRequestContext) => {
  let saving = false;
  let saved = false;
  return async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (request.headers.host !== `${LOOPBACK_ADDRESS}:${context.portOf()}`) {
      refuse(response, 403, 'This page answers only on its own local address.');
    } else if (String(request.url).split('?')[0] !== context.tokenPath) {
      refuse(response, 404, 'This link is not valid.');
    } else if (request.method === 'GET') {
      respond(response, 200, renderFormPage(context.tokenPath));
    } else if (request.method !== 'POST') {
      refuse(response, 405, 'Only the form of this page is accepted.');
    } else if (saving || saved) {
      refuse(response, 409, 'A key is being saved already.');
    } else {
      saving = true;
      saved = await saveKey(context, request, response).finally(() => {
        saving = false;
      });
    }
  };
};
