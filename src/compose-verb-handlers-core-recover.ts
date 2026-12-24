import { createRecoverPorts } from '#compose-recover.ts';
import {
  hasInvalidOverlay,
  hasInvalidProjection,
  hasStagedBaseRange,
  rangeRequestOf,
} from '#compose-verb-handlers-core-candidate.ts';
import type { CoreVerbHandlersOptions } from '#compose-verb-handlers-core-options.model.ts';
import { completed, contractRefusal, refused, requestInvalid } from '#compose-verb-handlers-core-result.ts';
import { hasInvalidUntracked } from '#compose-verb-handlers-core-untracked.ts';
import type { VerbHandler } from '#review-command/application/ports/verb-handlers.port.ts';
import { recoverLineage } from '#review-recover/application/recover-lineage/recover-lineage.use-case.ts';

// Maintenance sanctioned apart from the mode switch, like repair. The successor's target is selected with the same
// candidate flags `start` takes; `--preflight` is the read-only half that publishes the text to sign.
export const createRecoverHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    const contract = contractRefusal('review.recover', flags);
    if (contract !== undefined) {
      return contract;
    }
    if (hasInvalidProjection(flags)) {
      return requestInvalid('review.recover', 'projection');
    }
    if (hasInvalidOverlay(flags)) {
      return requestInvalid('review.recover', 'workspace-overlay');
    }
    if (hasStagedBaseRange(flags)) {
      return requestInvalid('review.recover', 'projection');
    }
    if (hasInvalidUntracked(flags)) {
      return requestInvalid('review.recover', 'untracked-scope');
    }
    const { actor, reason, preflight } = flags;
    const { baseRef, workspaceOverlay, projection, untracked } = rangeRequestOf(flags);
    const outcome = await recoverLineage(
      await createRecoverPorts(options),
      {
        predecessorLineage: flags['predecessor-lineage'],
        successorLineage: flags['successor-lineage'],
        disposition: flags['disposition'],
        expectedPredecessorRevision: flags['expected-predecessor-revision'],
        actor,
        reason,
        preflight,
        maintainerAuthorization: flags['maintainer-authorization'],
      },
      {
        committedOnly: flags['committed-only'] === 'true',
        ...(baseRef === undefined ? {} : { baseRef }),
        ...(workspaceOverlay === undefined ? {} : { workspaceOverlay }),
        ...(projection === undefined ? {} : { projection }),
        ...(untracked === undefined ? {} : { untracked }),
      },
    );
    return outcome.kind === 'refused'
      ? refused('review.recover', outcome, flags['predecessor-lineage'])
      : completed(outcome.wire);
  };
