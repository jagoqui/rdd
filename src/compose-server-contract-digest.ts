import type { ReviewCommandRunner } from '#mcp-server/application/ports/review-command-runner.port.ts';
import { toFailureEnvelope } from '#review-command/domain/failure-envelope/to-failure-envelope/to-failure-envelope.ts';
import { parseCommand } from '#review-command/domain/parse-command/parse-command.ts';

const DIGEST_CHECKED_VERBS: ReadonlyArray<string> = ['status', 'start'];

// A digest the agent copied from an older contract stops `status` and `start` before any use case runs; no digest, no check.
export const guardContractDigest =
  (run: ReviewCommandRunner, publishedDigest: string): ReviewCommandRunner =>
  async (command) => {
    const parsed = parseCommand(command);
    const sent = parsed.kind === 'parsed' ? parsed.flags['contract-digest'] : undefined;
    if (
      parsed.kind === 'parsed' &&
      DIGEST_CHECKED_VERBS.includes(parsed.verb) &&
      sent !== undefined &&
      sent !== publishedDigest
    ) {
      return {
        isError: true,
        body: toFailureEnvelope({ operation: `review.${parsed.verb}`, code: 'managed_assets_outdated' }),
      };
    }
    return run(command);
  };
