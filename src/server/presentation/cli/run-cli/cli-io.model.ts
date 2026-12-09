import type { HttpListen } from '#server/presentation/cli/parse-cli-args/parse-cli-args.model.ts';

export interface CliIo {
  readonly version: string;
  readonly cwd: () => string;
  readonly stdout: (text: string) => void;
  readonly stderr: (text: string) => void;
  readonly serve: (workspace: string, http?: HttpListen) => Promise<void>;
}
