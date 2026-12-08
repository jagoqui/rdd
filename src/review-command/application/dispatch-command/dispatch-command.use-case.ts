import type { DispatchOutcome } from '#review-command/application/dispatch-command/dispatch-command.model.ts';
import type { VerbHandlers } from '#review-command/application/ports/verb-handlers.port.ts';
import { parseCommand } from '#review-command/domain/parse-command/parse-command.ts';

export const dispatchCommand = async (
  handlers: VerbHandlers,
  command: ReadonlyArray<string>,
): Promise<DispatchOutcome> => {
  const parsed = parseCommand(command);
  if (parsed.kind === 'rejected') {
    return parsed;
  }
  const { verb, flags } = parsed;
  try {
    return { kind: 'completed', verb, result: await handlers[verb]({ flags }) };
  } catch (error) {
    return { kind: 'threw', verb, flags, error };
  }
};
