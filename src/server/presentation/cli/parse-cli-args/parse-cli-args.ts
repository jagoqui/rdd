import type { CliCommand } from '#server/presentation/cli/parse-cli-args/parse-cli-args.model.ts';

const VALUE_FLAGS = ['--workspace', '--port', '--host', '--allowed-host'] as const;
type ValueFlag = (typeof VALUE_FLAGS)[number];
const NEEDS: Record<ValueFlag, string> = {
  '--workspace': 'a directory',
  '--port': 'a port number between 0 and 65535',
  '--host': 'an address',
  '--allowed-host': 'a comma separated list of hostnames, without port or path',
};
// Unlike the value flags above, this one may repeat: every occurrence names one more root a review may target.
const ALLOW_ROOT_FLAG = '--allow-root';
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

// A bare hostname (or bracketed IPv6) with no port, scheme, path or whitespace; undefined when the entry is not one.
const hostnameOf = (entry: string): string | undefined => {
  try {
    const hostname = new URL(`http://${entry}`).hostname;
    return hostname === entry.toLowerCase() ? hostname : undefined;
  } catch {
    return undefined;
  }
};

const allowedHostsOf = (text: string): ReadonlyArray<string> | undefined => {
  const hostnames = text.split(',').map(hostnameOf);
  return hostnames.every((hostname) => hostname !== undefined) ? hostnames : undefined;
};

const needsPort = (values: Partial<Record<ValueFlag, string>>): CliCommand | undefined => {
  const orphan = (['--host', '--allowed-host'] as const).find((flag) => values[flag] !== undefined);
  return orphan === undefined ? undefined : error(`option '${orphan}' needs '--port'`);
};

const serve = (values: Partial<Record<ValueFlag, string>>): CliCommand => {
  const workspace = values['--workspace'];
  if (values['--port'] === undefined) {
    return needsPort(values) ?? { kind: 'serve', workspace };
  }
  const port = portOf(values['--port']);
  if (port === undefined) {
    return error(`option '--port' needs ${NEEDS['--port']}`);
  }
  const host = values['--host'] ?? DEFAULT_HTTP_HOST;
  if (values['--allowed-host'] === undefined) {
    return { kind: 'serve', workspace, http: { host, port } };
  }
  const allowedHosts = allowedHostsOf(values['--allowed-host']);
  return allowedHosts === undefined
    ? error(`option '--allowed-host' needs ${NEEDS['--allowed-host']}`)
    : { kind: 'serve', workspace, http: { host, port, allowedHosts } };
};

interface AllowRootSplit {
  readonly roots: Array<string>;
  // Every other argument, in order, for the value flags to read.
  readonly rest: Array<string>;
}

// Pulls every `--allow-root` out first, since it alone may repeat; undefined when one has no directory.
const splitAllowRoots = (argv: ReadonlyArray<string>): AllowRootSplit | undefined => {
  const split: AllowRootSplit = { roots: [], rest: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] ?? '';
    const spaced = argument === ALLOW_ROOT_FLAG;
    if (!(spaced || argument.startsWith(`${ALLOW_ROOT_FLAG}=`))) {
      split.rest.push(argument);
      continue;
    }
    const root = spaced ? followingValue(argv[index + 1]) : argument.slice(ALLOW_ROOT_FLAG.length + 1);
    if (root === undefined || root === '') {
      return undefined;
    }
    split.roots.push(root);
    index += spaced ? 1 : 0;
  }
  return split;
};

const withAllowRoots = (command: CliCommand, allowRoots: ReadonlyArray<string>): CliCommand =>
  command.kind === 'serve' && allowRoots.length > 0 ? { ...command, allowRoots } : command;

export const parseCliArgs = (all: ReadonlyArray<string>): CliCommand => {
  const split = splitAllowRoots(all);
  if (split === undefined) {
    return error(`option '${ALLOW_ROOT_FLAG}' needs a directory`);
  }
  const { roots: allowRoots, rest: argv } = split;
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
  return withAllowRoots(serve(values), allowRoots);
};
