import type { VerbName } from '#review-command/domain/command-verb/command-verb.model.ts';
import type { FAILURE_CATALOG } from '#review-command/domain/failure-envelope/failure-envelope.constants.ts';
import type { CURRENT_CONTRACT } from '#shared/domain/contract-registry/contract-registry.constants.ts';

export type FailureCode = keyof typeof FAILURE_CATALOG;

export type FailurePhase = 'preflight' | 'pre_native' | 'native_running' | 'native_committed' | 'reconciliation';

export type FailureMutationOutcome = 'not_started' | 'unknown' | 'committed';

export type FailureAuthorityApplicability =
  'current_target' | 'unrelated' | 'ambiguous' | 'corrupted' | 'not_evaluated';

export type FailureReplayability =
  'not_replayable' | 'exact_replay_safe' | 'status_required' | 'manual_action_required';

export type FailureNextAction =
  | 'correct_request'
  | 'retry'
  | 'retry_with_bounded_backoff'
  | 'review.status'
  | 'review.start'
  | 'explicit-maintainer-action'
  | 'stop';

export type FailureOperation = `review.${VerbName}` | 'review.command';

export interface FailureEntry {
  readonly phase: FailurePhase;
  readonly mutation_outcome: FailureMutationOutcome;
  readonly authority_applicability: FailureAuthorityApplicability;
  readonly retry_safe: boolean;
  readonly replayability: FailureReplayability;
  readonly next_action: FailureNextAction;
  readonly message: string;
}

export interface FailureContinuation {
  readonly operation: 'read_resource';
  readonly uri: string;
}

export interface FailureRequest {
  readonly operation: FailureOperation;
  readonly code: FailureCode;
  readonly detail?: string;
  readonly lineage?: string;
}

export interface RefusalFailureRequest {
  readonly operation: FailureOperation;
  readonly reason: string;
  readonly field?: string;
  readonly lineage?: string;
}

export interface FailureEnvelope extends FailureEntry {
  readonly schema: 'rdd.review-integration.failure/v2';
  readonly contract: typeof CURRENT_CONTRACT;
  readonly operation: FailureOperation;
  readonly code: FailureCode;
  readonly required_inputs: ReadonlyArray<never>;
  readonly lineage_id?: string;
  readonly continuation?: FailureContinuation;
}
