#!/usr/bin/env node
import { homedir } from 'node:os';

import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';

import { createReviewServer } from '#compose-server.ts';
import { startStreamableHttp } from '#http-entry/infrastructure/streamable-http-listener/streamable-http-listener.adapter.ts';
import statusViewHtml from '#mcp-server/infrastructure/status-view-asset/index.html?raw';
import { loadRemoteConnection } from '#remote-connector/application/load-remote-connection/load-remote-connection.use-case.ts';
import { createDynamicImportConnectorLoader } from '#remote-connector/infrastructure/dynamic-import-connector-loader/dynamic-import-connector-loader.adapter.ts';
import { formatConnectorRefusal } from '#remote-connector/presentation/format-connector-refusal/format-connector-refusal.ts';
import type { HttpListen } from '#server/presentation/cli/parse-cli-args/parse-cli-args.model.ts';
import { runCli } from '#server/presentation/cli/run-cli/run-cli.ts';
import packageJson from '../package.json' with { type: 'json' };

const HTTP_TOKEN_ENV = 'RDD_HTTP_TOKEN';
// Optional: absolute path or file URL of a module that connects this server to a gateway session. Absent means local.
const REMOTE_CONNECTOR_ENV = 'RDD_REMOTE_CONNECTOR';
// The wire identity stays `rdd-mcp`, as the binary, whatever the registry name of the package is (`@jagoqui/rdd`).
const SERVER_NAME = 'rdd-mcp';

const serve = async (workspace: string, http?: HttpListen, allowRoots?: ReadonlyArray<string>): Promise<void> => {
  // Created once, before the transport opens, and shared by every server the transport builds. A reference that
  // cannot be honored stops the start: falling back to local state would write it where the caller expects a remote one.
  const outcome = await loadRemoteConnection({
    reference: process.env[REMOTE_CONNECTOR_ENV],
    platform: process.platform,
    context: { workspace, env: process.env },
    loader: createDynamicImportConnectorLoader(),
  });
  if (outcome.kind === 'refused') {
    process.stderr.write(formatConnectorRefusal(outcome));
    throw new Error(outcome.reason);
  }
  const connection = outcome.kind === 'remote' ? outcome.connection : undefined;
  // One composition root for both transports; over HTTP each request builds its own server (stateless, RF-T2).
  const createServer = () =>
    createReviewServer({
      ...(connection === undefined ? {} : { remote: connection.remote, connector: connection.connector }),
      workspace,
      ...(allowRoots === undefined ? {} : { allowRoots }),
      env: process.env,
      homeDir: homedir(),
      platform: process.platform,
      fetch: globalThis.fetch,
      packageName: SERVER_NAME,
      packageVersion: packageJson.version,
      entryFile: process.argv[1],
      statusViewHtml,
    });
  if (http === undefined) {
    await createServer().connect(new StdioServerTransport());
    return;
  }
  const token = process.env[HTTP_TOKEN_ENV];
  const handle = await startStreamableHttp({
    ...http,
    bearerToken: token === undefined || token === '' ? undefined : token,
    createServer,
  });
  // Stdout stays free of protocol noise; the bound port goes to stderr so a launcher can read it.
  process.stderr.write(`rdd-mcp: listening on http://${http.host}:${handle.port}/mcp\n`);
};

process.exitCode = await runCli(process.argv.slice(2), {
  version: packageJson.version,
  cwd: () => process.cwd(),
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
  serve,
});
