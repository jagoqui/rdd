import { CLI_NAME, HELP_TEXT, START_FAILURE_TEXT } from '#server/presentation/cli/cli.constants.ts';
import { parseCliArgs } from '#server/presentation/cli/parse-cli-args/parse-cli-args.ts';
import type { CliIo } from '#server/presentation/cli/run-cli/cli-io.model.ts';

// Stdout belongs to the protocol once the server runs, so every diagnostic goes to stderr and never carries error text.
export const runCli = async (argv: ReadonlyArray<string>, io: CliIo): Promise<number> => {
  const command = parseCliArgs(argv);
  switch (command.kind) {
    case 'version':
      io.stdout(`${io.version}\n`);
      return 0;
    case 'help':
      io.stdout(HELP_TEXT);
      return 0;
    case 'error':
      io.stderr(`${CLI_NAME}: ${command.message}\n\n${HELP_TEXT}`);
      return 1;
    case 'serve':
      try {
        const workspace = command.workspace ?? io.cwd();
        await (command.http === undefined ? io.serve(workspace) : io.serve(workspace, command.http));
        return 0;
      } catch {
        io.stderr(START_FAILURE_TEXT);
        return 1;
      }
  }
};
