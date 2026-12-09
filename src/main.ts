#!/usr/bin/env node
import { homedir } from 'node:os';

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import { createReviewServer } from '#compose-server.ts';
import { startStreamableHttp } from '#http-entry/infrastructure/streamable-http-listener/streamable-http-listener.adapter.ts';
import type { HttpListen } from '#server/presentation/cli/parse-cli-args/parse-cli-args.model.ts';
import { runCli } from '#server/presentation/cli/run-cli/run-cli.ts';
import packageJson from '../package.json' with { type: 'json' };

const HTTP_TOKEN_ENV = 'RDD_HTTP_TOKEN';
// The wire identity stays `rdd-mcp`, as the binary, whatever the registry name of the package is (`@jagoqui/rdd`).
const SERVER_NAME = 'rdd-mcp';

const serve = async (workspace: string, http?: HttpListen): Promise<void> => {
  // One composition root for both transports; over HTTP each request builds its own server (stateless, RF-T2).
  const createServer = () =>
    createReviewServer({
      workspace,
      env: process.env,
      homeDir: homedir(),
      platform: process.platform,
      fetch: globalThis.fetch,
      packageName: SERVER_NAME,
      packageVersion: packageJson.version,
      entryFile: process.argv[1],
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
