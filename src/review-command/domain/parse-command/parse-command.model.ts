import type { VerbName } from '#review-command/domain/command-verb/command-verb.model.ts';

export type CommandRejectionCode =
  | 'command_empty'
  | 'verb_unknown'
  | 'verb_unsupported'
  | 'flag_forbidden'
  | 'flag_unknown'
  | 'flag_duplicate'
  | 'flag_value_missing'
  | 'flag_value_invalid'
  | 'token_unexpected';

export type CommandFlags = Readonly<Record<string, string>>;

export interface CommandRejection {
  readonly kind: 'rejected';
  readonly code: CommandRejectionCode;
  readonly detail?: string;
}

export type ParsedCommand =
  | { readonly kind: 'parsed'; readonly verb: VerbName; readonly flags: CommandFlags }
  | CommandRejection;
