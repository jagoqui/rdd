import { CLI_NAME, HELP_TEXT } from '#server/presentation/cli/cli.constants.ts';
import type { CliIo } from '#server/presentation/cli/run-cli/cli-io.model.ts';

const VERSION_FLAGS: ReadonlySet<string> = new Set(['--version', '-v']);
const HELP_FLAGS: ReadonlySet<string> = new Set(['--help', '-h']);

export const runCli = (argv: ReadonlyArray<string>, io: CliIo): number => {
  const [option] = argv;
  if (option !== undefined && VERSION_FLAGS.has(option)) {
    io.stdout(`${io.version}\n`);
    return 0;
  }
  if (option === undefined || HELP_FLAGS.has(option)) {
    io.stdout(HELP_TEXT);
    return 0;
  }
  io.stderr(`${CLI_NAME}: unknown option '${option}'\n\n${HELP_TEXT}`);
  return 1;
};
