import type { CommandRunner } from '#reviewer-backend/application/ports/command-runner.port.ts';

export interface ServerFacts {
  readonly workspace: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly homeDir: string;
  readonly platform: NodeJS.Platform;
  // The native-command seam of the OS keychain; absent means the real one.
  readonly commandRunner?: CommandRunner;
  readonly fetch: typeof fetch;
  readonly packageName: string;
  readonly packageVersion: string;
  readonly entryFile: string | undefined;
}
