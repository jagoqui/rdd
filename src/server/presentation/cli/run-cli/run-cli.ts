import { CLI_NAME, HELP_TEXT, START_FAILURE_TEXT } from '#server/presentation/cli/cli.constants.ts';
import { parseCliArgs } from '#server/presentation/cli/parse-cli-args/parse-cli-args.ts';
import type { CliIo } from '#server/presentation/cli/run-cli/cli-io.model.ts';
import { matchKind } from '#shared/domain/match-kind/match-kind.ts';

// Stdout belongs to the protocol once the server runs, so every diagnostic goes to stderr and never carries error text.
export const runCli = async (argv: ReadonlyArray<string>, io: CliIo): Promise<number> => {
  const command = parseCliArgs(argv);
  return matchKind(command, {
    version: async (): Promise<number> => {
      io.stdout(`${io.version}\n`);
      return 0;
    },
    help: async () => {
      io.stdout(HELP_TEXT);
      return 0;
    },
    error: async ({ message }) => {
      io.stderr(`${CLI_NAME}: ${message}\n\n${HELP_TEXT}`);
      return 1;
    },
    serve: async ({ workspace: requested, http, allowRoots }) => {
      try {
        const workspace = requested ?? io.cwd();
        if (allowRoots !== undefined) {
          await io.serve(workspace, http, allowRoots);
        } else {
          await (http === undefined ? io.serve(workspace) : io.serve(workspace, http));
        }
        return 0;
      } catch {
        io.stderr(START_FAILURE_TEXT);
        return 1;
      }
    },
  });
};
