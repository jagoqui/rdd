#!/usr/bin/env node
import { runCli } from '#server/presentation/cli/run-cli/run-cli.ts';
import packageJson from '../package.json' with { type: 'json' };

process.exitCode = runCli(process.argv.slice(2), {
  version: packageJson.version,
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
});
