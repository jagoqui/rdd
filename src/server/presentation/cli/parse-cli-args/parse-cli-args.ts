import type { CliCommand } from '#server/presentation/cli/parse-cli-args/parse-cli-args.model.ts';

const VALUE_FLAGS = ['--workspace', '--port', '--host'] as const;
type ValueFlag = (typeof VALUE_FLAGS)[number];
const NEEDS: Record<ValueFlag, string> = {
  '--workspace': 'a directory',
  '--port': 'a port number between 0 and 65535',
  '--host': 'an address',
};
const VERSION_FLAGS: ReadonlyArray<string> = ['--version', '-v'];
const HELP_FLAGS: ReadonlyArray<string> = ['--help', '-h'];
const DEFAULT_HTTP_HOST = '127.0.0.1';
const MAX_PORT = 65_535;

const error = (message: string): CliCommand => ({ kind: 'error', message });

const followingValue = (following: string | undefined): string | undefined =>
  following?.startsWith('-') === true ? undefined : following;

const flagOf = (argument: string): ValueFlag | undefined =>
  VALUE_FLAGS.find((flag) => argument === flag || argument.startsWith(`${flag}=`));

const optionValue = (flag: ValueFlag, argument: string, following: string | undefined): string | undefined =>
  argument === flag ? followingValue(following) : argument.slice(flag.length + 1);

const portOf = (text: string): number | undefined => {
  const port = Number(text);
  return /^\d+$/.test(text) && port <= MAX_PORT ? port : undefined;
};

const serve = (values: Partial<Record<ValueFlag, string>>): CliCommand => {
  const workspace = values['--workspace'];
  if (values['--port'] === undefined) {
    return values['--host'] === undefined ? { kind: 'serve', workspace } : error("option '--host' needs '--port'");
  }
  const port = portOf(values['--port']);
  return port === undefined
    ? error(`option '--port' needs ${NEEDS['--port']}`)
    : { kind: 'serve', workspace, http: { host: values['--host'] ?? DEFAULT_HTTP_HOST, port } };
};

export const parseCliArgs = (argv: ReadonlyArray<string>): CliCommand => {
  const values: Partial<Record<ValueFlag, string>> = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] ?? '';
    if (VERSION_FLAGS.includes(argument)) {
      return { kind: 'version' };
    }
    if (HELP_FLAGS.includes(argument)) {
      return { kind: 'help' };
    }
    const flag = flagOf(argument);
    if (flag === undefined) {
      return error(`unknown option '${argument}'`);
    }
    if (values[flag] !== undefined) {
      return error(`option '${flag}' was given more than once`);
    }
    const value = optionValue(flag, argument, argv[index + 1]);
    if (value === undefined || value === '') {
      return error(`option '${flag}' needs ${NEEDS[flag]}`);
    }
    values[flag] = value;
    index += argument === flag ? 1 : 0;
  }
  return serve(values);
};
