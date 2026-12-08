#!/usr/bin/env node
import { homedir } from 'node:os';

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import { createReviewServer } from '#compose-server.ts';
import { runCli } from '#server/presentation/cli/run-cli/run-cli.ts';
import packageJson from '../package.json' with { type: 'json' };

const serve = async (workspace: string): Promise<void> => {
  const server = createReviewServer({
    workspace,
    env: process.env,
    homeDir: homedir(),
    platform: process.platform,
    fetch: globalThis.fetch,
    packageName: packageJson.name,
    packageVersion: packageJson.version,
    entryFile: process.argv[1],
  });
  await server.connect(new StdioServerTransport());
};

process.exitCode = await runCli(process.argv.slice(2), {
  version: packageJson.version,
  cwd: () => process.cwd(),
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
  serve,
});
