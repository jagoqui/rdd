import type { HttpListen } from '#server/presentation/cli/parse-cli-args/parse-cli-args.model.ts';

export interface CliIo {
  readonly version: string;
  readonly cwd: () => string;
  readonly stdout: (text: string) => void;
  readonly stderr: (text: string) => void;
  // `allowRoots` is passed only when `--allow-root` was given, so a server without it is called exactly as before.
  readonly serve: (workspace: string, http?: HttpListen, allowRoots?: ReadonlyArray<string>) => Promise<void>;
}
