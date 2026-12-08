export interface CommandRequest {
  readonly file: string;
  readonly args: ReadonlyArray<string>;
  readonly stdin?: string;
}

// `not_started`: the binary is missing, cannot be run, or timed out. Never carries output, so no secret leaks through it.
export type CommandOutcome =
  | { readonly kind: 'exited'; readonly exitCode: number; readonly stdout: string }
  | { readonly kind: 'not_started' };

export interface CommandRunner {
  readonly run: (request: CommandRequest) => Promise<CommandOutcome>;
}
