import { request } from 'node:http';
import { connect as netConnect } from 'node:net';
import type { KeySaveOutcome as CredentialSaveOutcome } from '#mcp-server/application/ports/reviewer-key-saver.port.ts';
import { createLoopbackConnectPage } from '#mcp-server/infrastructure/loopback-connect-page/loopback-connect-page.adapter.ts';

export const SECRET = 'sk-sentinel-9f3a1c';
export const TOKEN = 'tok-abc_123';

interface Reply {
  readonly status: number;
  readonly headers: Record<string, string | Array<string> | undefined>;
  readonly text: string;
}

export const send = (
  url: string,
  { method = 'GET', body, host, path }: { method?: string; body?: string; host?: string; path?: string } = {},
): Promise<Reply> =>
  new Promise((resolve, reject) => {
    const target = new URL(url);
    const outgoing = request(
      {
        host: target.hostname,
        port: target.port,
        path: path ?? target.pathname,
        method,
        headers: { ...(host === undefined ? {} : { Host: host }), 'Content-Type': 'application/x-www-form-urlencoded' },
      },
      (incoming) => {
        let text = '';
        incoming.on('data', (chunk) => {
          text += chunk;
        });
        incoming.on('end', () => resolve({ status: incoming.statusCode ?? 0, headers: incoming.headers, text }));
      },
    );
    outgoing.on('error', reject);
    outgoing.end(body);
  });

export const form = (key: string): string => new URLSearchParams({ key }).toString();

const setup = (save: (secret: string) => Promise<CredentialSaveOutcome> = async () => ({ kind: 'saved' })) => {
  const store = { save: vi.fn(save) };
  const timers: Array<{ task: () => void; delayMs: number; cancel: ReturnType<typeof vi.fn> }> = [];
  const scheduler = (task: () => void, delayMs: number) => {
    const cancel = vi.fn();
    timers.push({ task, delayMs, cancel });
    return cancel;
  };
  const connect = createLoopbackConnectPage({ store, scheduler, newToken: () => TOKEN });
  return { store, timers, connect };
};

const opened: Array<ReturnType<typeof setup>> = [];
export const page = (save?: (secret: string) => Promise<CredentialSaveOutcome>) => {
  const harness = setup(save);
  opened.push(harness);
  return harness;
};

export const closeOpenedPages = (): void => {
  for (const { timers } of opened.splice(0)) {
    for (const { task } of timers) {
      task();
    }
  }
};

// Starts a POST that promises more body than it sends, then drops the connection.
export const dropMidBody = (url: string, tokenPath: string): Promise<void> => {
  const { port } = new URL(url);
  return new Promise((resolve) => {
    const socket = netConnect(Number(port), '127.0.0.1', () => {
      socket.write(`POST ${tokenPath} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nContent-Length: 100\r\n\r\nkey=`);
      socket.on('drain', () => undefined);
      setTimeout(() => socket.destroy(), 20).unref();
      socket.on('close', () => resolve());
    });
  });
};
