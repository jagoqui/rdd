import type { CommandRequest, CommandRunner } from '#reviewer-backend/application/ports/command-runner.port.ts';

// The native commands of one operating system: how to read the key back and how to write a new one.
export interface KeychainCommands {
  readonly read: CommandRequest;
  readonly write: (secret: string) => CommandRequest;
  // Rejects, before any command runs, a secret the write command could not carry without guessing an escaping.
  readonly accepts: (secret: string) => boolean;
}

export interface OsKeychainOptions {
  readonly platform: NodeJS.Platform;
  readonly runner: CommandRunner;
}
