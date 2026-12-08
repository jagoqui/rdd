import { execFile } from 'node:child_process';

import type { CommandRunner } from '#reviewer-backend/application/ports/command-runner.port.ts';
import {
  COMMAND_MAX_OUTPUT_BYTES,
  COMMAND_TIMEOUT_MS,
} from '#reviewer-backend/infrastructure/node-command-runner/node-command-runner.constants.ts';

// Runs a binary with an argument vector and never a shell, so nothing is interpolated or re-parsed.
// A numeric `code` on the error is the process exit code; any other failure means the command never ran to its end.
export const createNodeCommandRunner = (): CommandRunner => ({
  run: ({ file, args, stdin }) =>
    new Promise((resolve) => {
      const child = execFile(
        file,
        [...args],
        { timeout: COMMAND_TIMEOUT_MS, maxBuffer: COMMAND_MAX_OUTPUT_BYTES, encoding: 'utf8', windowsHide: true },
        (error, stdout) => {
          if (error === null) {
            resolve({ kind: 'exited', exitCode: 0, stdout });
          } else if (typeof error.code === 'number') {
            resolve({ kind: 'exited', exitCode: error.code, stdout });
          } else {
            resolve({ kind: 'not_started' });
          }
        },
      );
      child.stdin?.on('error', () => undefined);
      child.stdin?.end(stdin);
    }),
});
