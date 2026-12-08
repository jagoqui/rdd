import type { VerbName } from '#review-command/domain/command-verb/command-verb.model.ts';
import type { CommandFlags } from '#review-command/domain/parse-command/parse-command.model.ts';

export interface VerbInvocation {
  readonly flags: CommandFlags;
}

export interface VerbResult {
  readonly isError: boolean;
  readonly body: object;
}

export type VerbHandler = (invocation: VerbInvocation) => Promise<VerbResult>;

export type VerbHandlers = { readonly [Verb in VerbName]: VerbHandler };
