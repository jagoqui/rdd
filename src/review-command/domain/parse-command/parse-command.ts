import {
  FORBIDDEN_FLAGS,
  OPERATION_PREFIX,
  UNSUPPORTED_VERBS,
  VERB_NAMES,
  VERB_SPECS,
} from '#review-command/domain/command-verb/command-verb.constants.ts';
import type { VerbName, VerbSpec } from '#review-command/domain/command-verb/command-verb.model.ts';
import type {
  CommandFlags,
  CommandRejection,
  ParsedCommand,
} from '#review-command/domain/parse-command/parse-command.model.ts';

const FLAG_MARK = '--';
// A path may hold a newline but never a NUL, so NUL keeps the occurrences of a repeatable flag apart.
const REPEAT_SEPARATOR = '\0';
const BOOLEAN_VALUES: ReadonlyArray<string> = ['true', 'false'];

interface FlagEntry {
  readonly kind: 'flag';
  readonly name: string;
  readonly value: string;
  readonly consumed: number;
}

const rejected = (code: CommandRejection['code'], detail?: string): CommandRejection =>
  detail === undefined ? { kind: 'rejected', code } : { kind: 'rejected', code, detail };

const isVerbName = (name: string): name is VerbName => VERB_NAMES.some((verb) => verb === name);

const resolveVerb = (head: string): VerbName | CommandRejection => {
  const name = head.startsWith(OPERATION_PREFIX) ? head.slice(OPERATION_PREFIX.length) : head;
  if (isVerbName(name)) {
    return name;
  }
  return rejected(UNSUPPORTED_VERBS.includes(name) ? 'verb_unsupported' : 'verb_unknown', name);
};

const readEntry = (spec: VerbSpec, token: string, following: string | undefined): FlagEntry | CommandRejection => {
  const body = token.slice(FLAG_MARK.length);
  const equals = body.indexOf('=');
  const name = equals === -1 ? body : body.slice(0, equals);
  const inline = equals === -1 ? undefined : body.slice(equals + 1);
  if (FORBIDDEN_FLAGS.includes(name)) {
    return rejected('flag_forbidden', name);
  }
  if (spec.boolean.includes(name)) {
    const value = inline ?? 'true';
    return BOOLEAN_VALUES.includes(value)
      ? { kind: 'flag', name, value, consumed: 1 }
      : rejected('flag_value_invalid', name);
  }
  if (!(spec.value.includes(name) || spec.repeatable?.includes(name) === true)) {
    return rejected('flag_unknown', name);
  }
  if (inline !== undefined) {
    return inline === '' ? rejected('flag_value_missing', name) : { kind: 'flag', name, value: inline, consumed: 1 };
  }
  return following === undefined || following.startsWith(FLAG_MARK)
    ? rejected('flag_value_missing', name)
    : { kind: 'flag', name, value: following, consumed: 2 };
};

const parseArguments = (verb: VerbName, tokens: ReadonlyArray<string>): ParsedCommand => {
  const spec: VerbSpec = VERB_SPECS[verb];
  const flags = new Map<string, string>();
  let remaining = tokens;
  let [token, following] = remaining;
  while (token !== undefined) {
    if (!token.startsWith(FLAG_MARK)) {
      if (spec.positional === undefined || flags.has(spec.positional) || token.startsWith('-')) {
        return rejected('token_unexpected', token);
      }
      flags.set(spec.positional, token);
      remaining = remaining.slice(1);
    } else {
      const entry = readEntry(spec, token, following);
      if (entry.kind === 'rejected') {
        return entry;
      }
      const earlier = flags.get(entry.name);
      if (earlier !== undefined && spec.repeatable?.includes(entry.name) !== true) {
        return rejected('flag_duplicate', entry.name);
      }
      flags.set(entry.name, earlier === undefined ? entry.value : `${earlier}${REPEAT_SEPARATOR}${entry.value}`);
      remaining = remaining.slice(entry.consumed);
    }
    [token, following] = remaining;
  }
  const parsedFlags: CommandFlags = Object.fromEntries(flags);
  return { kind: 'parsed', verb, flags: parsedFlags };
};

export const parseCommand = (command: ReadonlyArray<string>): ParsedCommand => {
  const [head, ...tokens] = command;
  if (head === undefined) {
    return rejected('command_empty');
  }
  const verb = resolveVerb(head);
  return typeof verb === 'string' ? parseArguments(verb, tokens) : verb;
};
