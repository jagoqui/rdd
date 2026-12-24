import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import { NodeStreamableHTTPServerTransport } from '@modelcontextprotocol/node';
import { LOOPBACK_HOSTNAMES } from '#http-entry/domain/guard-http-request/guard-http-request.constants.ts';
import type { HttpGuardPolicy } from '#http-entry/domain/guard-http-request/guard-http-request.model.ts';
import { guardHttpRequest } from '#http-entry/domain/guard-http-request/guard-http-request.ts';
import { boundPort } from '#http-entry/infrastructure/streamable-http-listener/bound-port.ts';
import {
  MAX_BODY_BYTES,
  NON_LOOPBACK_WITHOUT_TOKEN,
} from '#http-entry/infrastructure/streamable-http-listener/streamable-http-listener.constants.ts';
import type {
  StreamableHttpHandle,
  StreamableHttpOptions,
} from '#http-entry/infrastructure/streamable-http-listener/streamable-http-listener.model.ts';

const ALLOW_HEADER = 'Allow';

const send = (response: ServerResponse, status: number, headers: Record<string, string> = {}): void => {
  if (!response.headersSent) {
    response.writeHead(status, headers);
  }
  response.end();
};

type Body = { readonly kind: 'json'; readonly value: unknown } | { readonly kind: 'too_large' | 'invalid' };

const readBody = async (request: IncomingMessage): Promise<Body> => {
  const chunks: Array<Uint8Array> = [];
  let size = 0;
  for await (const chunk of request) {
    const bytes: Uint8Array = chunk;
    size += bytes.length;
    if (size > MAX_BODY_BYTES) {
      return { kind: 'too_large' };
    }
    chunks.push(bytes);
  }
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return { kind: 'json', value };
  } catch {
    return { kind: 'invalid' };
  }
};

const policyFor = (options: StreamableHttpOptions): HttpGuardPolicy => {
  const loopback = LOOPBACK_HOSTNAMES.includes(options.host);
  return {
    allowedHostnames: new Set([...(loopback ? LOOPBACK_HOSTNAMES : [options.host]), ...(options.allowedHosts ?? [])]),
    bearerToken: options.bearerToken,
  };
};

const serveRequest = async (
  request: IncomingMessage,
  response: ServerResponse,
  options: StreamableHttpOptions,
  policy: HttpGuardPolicy,
): Promise<void> => {
  const verdict = guardHttpRequest(
    {
      method: request.method,
      path: new URL(String(request.url), 'http://placeholder').pathname,
      host: request.headers.host,
      origin: request.headers.origin,
      authorization: request.headers.authorization,
    },
    policy,
  );
  if (!verdict.allowed) {
    send(response, verdict.status, verdict.allow === undefined ? {} : { [ALLOW_HEADER]: verdict.allow });
    return;
  }
  const body = await readBody(request);
  if (body.kind !== 'json') {
    send(response, body.kind === 'too_large' ? 413 : 400);
    return;
  }
  const server = options.createServer();
  const transport = new NodeStreamableHTTPServerTransport({ sessionIdGenerator: undefined }); // no session id generator: stateless;
  response.on('close', () => {
    void transport.close();
    void server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(request, response, body.value);
};

// Stdout is not involved: the only output is the HTTP response, and a failure never carries error text.
export const startStreamableHttp = async (options: StreamableHttpOptions): Promise<StreamableHttpHandle> => {
  const policy = policyFor(options);
  if (!LOOPBACK_HOSTNAMES.includes(options.host) && options.bearerToken === undefined) {
    throw new Error(NON_LOOPBACK_WITHOUT_TOKEN);
  }
  const http: Server = createServer((request, response) => {
    serveRequest(request, response, options, policy).catch(() => send(response, 500));
  });
  await new Promise<void>((resolve, reject) => {
    http.once('error', reject);
    http.listen(options.port, options.host, resolve);
  });
  return {
    port: boundPort(http.address()),
    close: () =>
      new Promise<void>((resolve) => {
        http.close(() => resolve());
        http.closeAllConnections();
      }),
  };
};
