import { dispatchCommand } from '#review-command/application/dispatch-command/dispatch-command.use-case.ts';
import type { VerbHandlers, VerbResult } from '#review-command/application/ports/verb-handlers.port.ts';
import { failureCodeOfError } from '#review-command/domain/failure-envelope/failure-code-of-error/failure-code-of-error.ts';
import type { FailureRequest } from '#review-command/domain/failure-envelope/failure-envelope.model.ts';
import { toFailureEnvelope } from '#review-command/domain/failure-envelope/to-failure-envelope/to-failure-envelope.ts';

const failure = (request: FailureRequest): VerbResult => ({ isError: true, body: toFailureEnvelope(request) });

// The only door the transport uses: every outcome is either a verb result or a typed failure envelope.
export const runReviewCommand = async (handlers: VerbHandlers, command: ReadonlyArray<string>): Promise<VerbResult> => {
  const outcome = await dispatchCommand(handlers, command);
  switch (outcome.kind) {
    case 'completed':
      return outcome.result;
    case 'threw': {
      const { lineage } = outcome.flags;
      return failure({
        operation: `review.${outcome.verb}`,
        code: failureCodeOfError(outcome.error),
        ...(lineage === undefined ? {} : { lineage }),
      });
    }
    case 'rejected':
      return failure({
        operation: 'review.command',
        code: outcome.code,
        ...(outcome.detail === undefined ? {} : { detail: outcome.detail }),
      });
  }
};
