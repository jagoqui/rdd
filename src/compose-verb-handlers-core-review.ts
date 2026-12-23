import { createReviewPorts } from '#compose-review.ts';
import {
  hasInvalidOverlay,
  hasInvalidProjection,
  hasStagedBaseRange,
  rangeRequestOf,
  selectionRequestOf,
} from '#compose-verb-handlers-core-candidate.ts';
import type { CoreVerbHandlersOptions } from '#compose-verb-handlers-core-options.model.ts';
import { completed, contractRefusal, failed, requestInvalid } from '#compose-verb-handlers-core-result.ts';
import { hasInvalidUntracked } from '#compose-verb-handlers-core-untracked.ts';
import type { VerbHandler, VerbResult } from '#review-command/application/ports/verb-handlers.port.ts';
import type { FailureOperation } from '#review-command/domain/failure-envelope/failure-envelope.model.ts';
import { boundStatus } from '#review-start/application/bound-status/bound-status.use-case.ts';
import type { ConsentPrompt } from '#review-start/application/ports/consent-composer.port.ts';
import { startReview } from '#review-start/application/start-review/start-review.use-case.ts';
import { statusPreflight } from '#review-start/application/status-preflight/status-preflight.use-case.ts';
import type { StartResultWire, StatusWire } from '#review-start/domain/start-result/start-result.model.ts';

const CONSENT_ANSWERS = ['granted', 'declined'] as const;

const resultOfWire = (
  operation: FailureOperation,
  wire: StatusWire | StartResultWire | ConsentPrompt,
  lineage?: string,
): VerbResult =>
  wire.action === 'refused'
    ? failed({ operation, reason: wire.reason_code, ...(lineage === undefined ? {} : { lineage }) })
    : completed(wire);

export const createStatusHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    const refusal = contractRefusal('review.status', flags);
    if (refusal !== undefined) {
      return refusal;
    }
    if (hasInvalidProjection(flags)) {
      return requestInvalid('review.status', 'projection');
    }
    if (hasInvalidOverlay(flags)) {
      return requestInvalid('review.status', 'workspace-overlay');
    }
    if (hasStagedBaseRange(flags)) {
      return requestInvalid('review.status', 'projection');
    }
    if (hasInvalidUntracked(flags)) {
      return requestInvalid('review.status', 'untracked-scope');
    }
    const ports = await createReviewPorts(options);
    const { lineage, revision, target: named } = flags;
    if (lineage === undefined) {
      return resultOfWire(
        'review.status',
        await statusPreflight(ports, { ...rangeRequestOf(flags), ...selectionRequestOf(flags) }),
      );
    }
    const target = named ?? flags['target-evidence'];
    const wire = await boundStatus(ports, {
      lineage,
      ...(revision === undefined ? {} : { revision }),
      ...(target === undefined ? {} : { target }),
    });
    return resultOfWire('review.status', wire, lineage);
  };

export const createStartHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    const refusal = contractRefusal('review.start', flags);
    if (refusal !== undefined) {
      return refusal;
    }
    if (hasInvalidProjection(flags)) {
      return requestInvalid('review.start', 'projection');
    }
    if (hasInvalidOverlay(flags)) {
      return requestInvalid('review.start', 'workspace-overlay');
    }
    if (hasStagedBaseRange(flags)) {
      return requestInvalid('review.start', 'projection');
    }
    if (hasInvalidUntracked(flags)) {
      return requestInvalid('review.start', 'untracked-scope');
    }
    const { consent } = flags;
    const answer = CONSENT_ANSWERS.find((known) => known === consent);
    if (consent !== undefined && answer === undefined) {
      return requestInvalid('review.start', 'consent');
    }
    const targetEvidence = flags['target-evidence'];
    const wire = await startReview(await createReviewPorts(options), {
      ...rangeRequestOf(flags),
      ...selectionRequestOf(flags),
      ...(targetEvidence === undefined ? {} : { targetEvidence }),
      ...(answer === undefined ? {} : { consent: answer }),
      ...(options.consentChannel === undefined ? {} : { consentChannel: options.consentChannel }),
    });
    return resultOfWire('review.start', wire);
  };
