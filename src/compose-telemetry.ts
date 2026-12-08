import type { ReviewCommandRunner } from '#mcp-server/application/ports/review-command-runner.port.ts';
import { parseCommand } from '#review-command/domain/parse-command/parse-command.ts';
import type { ObserveVerbPorts } from '#telemetry/application/observe-verb/observe-verb.model.ts';
import { observeVerb } from '#telemetry/application/observe-verb/observe-verb.ts';

const REJECTED = 'rejected';

// RF-O: reports every command that reaches the server (the verb it names, or `rejected`), never what it carried.
export const observeCommands =
  (run: ReviewCommandRunner, ports: ObserveVerbPorts): ReviewCommandRunner =>
  (command) => {
    const parsed = parseCommand(command);
    return observeVerb(ports, parsed.kind === 'parsed' ? parsed.verb : REJECTED, () => run(command));
  };
