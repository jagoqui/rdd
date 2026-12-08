import { createServer } from 'node:http';

import type { ConnectLink, ReviewerConnection } from '#mcp-server/application/ports/reviewer-connection.port.ts';
import {
  createConnectRequestHandler,
  refuse,
} from '#mcp-server/infrastructure/loopback-connect-page/handle-connect-request.ts';
import { listeningPort } from '#mcp-server/infrastructure/loopback-connect-page/listening-port.ts';
import {
  CONNECT_PATH_PREFIX,
  LOOPBACK_ADDRESS,
  PAGE_LIFETIME_MS,
} from '#mcp-server/infrastructure/loopback-connect-page/loopback-connect-page.constants.ts';
import type { LoopbackConnectPageOptions } from '#mcp-server/infrastructure/loopback-connect-page/loopback-connect-page.model.ts';

// RF-T6: a local page where the human types the key once. It listens on loopback only, answers only its own host name
// (against DNS rebinding), takes a single-use token in the path, and closes after one save or after its lifetime.
export const createLoopbackConnectPage = ({
  store,
  scheduler,
  newToken,
  lifetimeMs = PAGE_LIFETIME_MS,
}: LoopbackConnectPageOptions): ReviewerConnection => {
  let current: Promise<ConnectLink> | undefined;

  const open = async (): Promise<ConnectLink> => {
    const tokenPath = `${CONNECT_PATH_PREFIX}${newToken()}`;
    let settle!: (saved: boolean) => void;
    const saved = new Promise<boolean>((resolve) => {
      settle = resolve;
    });
    const handle = createConnectRequestHandler({
      store,
      tokenPath,
      portOf: () => listeningPort(server.address()),
      onSaved: () => close(true),
    });
    const server = createServer((request, response) => {
      handle(request, response).catch(() => refuse(response, 500, 'Something went wrong; nothing was stored.'));
    });
    server.unref();
    const cancelTimer = scheduler(() => close(false), lifetimeMs);
    let closed = false;
    const close = (wasSaved: boolean): void => {
      if (closed) {
        return;
      }
      closed = true;
      cancelTimer();
      current = undefined;
      server.close();
      server.closeAllConnections();
      settle(wasSaved);
    };
    try {
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, LOOPBACK_ADDRESS, resolve);
      });
    } catch (error) {
      close(false);
      throw error;
    }
    return { url: `http://${LOOPBACK_ADDRESS}:${listeningPort(server.address())}${tokenPath}`, saved };
  };

  return () => {
    current ??= open();
    return current;
  };
};
