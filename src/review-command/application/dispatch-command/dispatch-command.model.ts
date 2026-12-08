import type { VerbResult } from '#review-command/application/ports/verb-handlers.port.ts';
import type { VerbName } from '#review-command/domain/command-verb/command-verb.model.ts';
import type { CommandFlags, CommandRejection } from '#review-command/domain/parse-command/parse-command.model.ts';

export type DispatchOutcome =
  | { readonly kind: 'completed'; readonly verb: VerbName; readonly result: VerbResult }
  | { readonly kind: 'threw'; readonly verb: VerbName; readonly flags: CommandFlags; readonly error: unknown }
  | CommandRejection;
