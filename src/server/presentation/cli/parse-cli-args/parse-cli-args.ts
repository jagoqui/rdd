import type { CliCommand } from '#server/presentation/cli/parse-cli-args/parse-cli-args.model.ts';

const WORKSPACE_FLAG = '--workspace';
const WORKSPACE_PREFIX = `${WORKSPACE_FLAG}=`;
const VERSION_FLAGS: ReadonlyArray<string> = ['--version', '-v'];
const HELP_FLAGS: ReadonlyArray<string> = ['--help', '-h'];

const error = (message: string): CliCommand => ({ kind: 'error', message });

const followingValue = (following: string | undefined): string | undefined =>
  following?.startsWith('-') === true ? undefined : following;

const workspaceValue = (argument: string, following: string | undefined): string | undefined =>
  argument.startsWith(WORKSPACE_PREFIX) ? argument.slice(WORKSPACE_PREFIX.length) : followingValue(following);

const isWorkspaceFlag = (argument: string): boolean =>
  argument === WORKSPACE_FLAG || argument.startsWith(WORKSPACE_PREFIX);

export const parseCliArgs = (argv: ReadonlyArray<string>): CliCommand => {
  let workspace: string | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] ?? '';
    if (VERSION_FLAGS.includes(argument)) {
      return { kind: 'version' };
    }
    if (HELP_FLAGS.includes(argument)) {
      return { kind: 'help' };
    }
    if (!isWorkspaceFlag(argument)) {
      return error(`unknown option '${argument}'`);
    }
    if (workspace !== undefined) {
      return error(`option '${WORKSPACE_FLAG}' was given more than once`);
    }
    const value = workspaceValue(argument, argv[index + 1]);
    if (value === undefined || value === '') {
      return error(`option '${WORKSPACE_FLAG}' needs a directory`);
    }
    workspace = value;
    index += argument === WORKSPACE_FLAG ? 1 : 0;
  }
  return { kind: 'serve', workspace };
};
