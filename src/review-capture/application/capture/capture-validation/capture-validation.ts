import type { CaptureRefusal } from '#review-capture/application/capture/capture.model.ts';
import type {
  CaptureValidationOutcome,
  ValidationCaptureRequest,
  ValidationCommit,
  ValidationPorts,
} from '#review-capture/application/capture/capture-validation/capture-validation.model.ts';
import { commitValidation } from '#review-capture/application/capture/capture-validation/commit-validation/commit-validation.ts';
import { prepareValidatorPrompt } from '#review-capture/application/capture/prepare-validator-prompt/prepare-validator-prompt.ts';
import type { SettledCorrection } from '#review-capture/application/correction/correction.model.ts';
import { settleCorrection } from '#review-capture/application/correction/settle-correction/settle-correction.ts';
import type {
  CaptureRecord,
  FrozenReviewer,
  RecordCorrection,
} from '#review-capture/domain/capture-record/capture-record.model.ts';
import { planRequestHash } from '#review-capture/domain/correction-plan/plan-request-hash/plan-request-hash.ts';
import { MAX_VALIDATOR_ATTEMPTS } from '#review-capture/domain/reduction/settle-validation/settle-validation.constants.ts';
import type { ValidationOutcome } from '#review-capture/domain/reduction/settle-validation/settle-validation.model.ts';
import { settleValidation } from '#review-capture/domain/reduction/settle-validation/settle-validation.ts';
import { admitValidatorResult } from '#review-capture/domain/validator/admit-validator-result/admit-validator-result.ts';
import { matchKind } from '#shared/domain/match-kind/match-kind.ts';

type Binding =
  | { readonly kind: 'bound'; readonly proposedLines: number }
  | { readonly kind: 'refused'; readonly reason: CaptureRefusal };

type Settled = Extract<SettledCorrection, { readonly kind: 'settled' }>;

interface ValidationRun {
  readonly request: ValidationCaptureRequest;
  readonly record: CaptureRecord;
  readonly reviewer: FrozenReviewer;
  readonly settled: Settled;
  readonly correction: RecordCorrection;
}

const bindingOf = (record: CaptureRecord, request: ValidationCaptureRequest): Binding => {
  const proposedLines = record.capture.correction?.proposedLines;
  return record.status === 'correction_required' &&
    record.phaseRevision === request.phaseRevision &&
    proposedLines !== undefined &&
    planRequestHash(record) === request.requestHash
    ? { kind: 'bound', proposedLines }
    : { kind: 'refused', reason: 'capture_binding_mismatch' };
};

const readOriginalPaths = async (
  { contexts, limits }: ValidationPorts,
  record: CaptureRecord,
): Promise<ReadonlyArray<string> | CaptureRefusal> => {
  const outcome = await contexts.read(record.target, limits);
  if (outcome.kind === 'unreadable') {
    return 'candidate_unreadable';
  }
  return outcome.kind === 'over_budget'
    ? 'lens_context_budget_exceeded'
    : outcome.context.manifest.map(({ path }) => path);
};

const commitOutcome = (
  ports: ValidationPorts,
  request: ValidationCaptureRequest,
  outcome: ValidationOutcome,
): Promise<ValidationCommit> => {
  const acknowledgementToken = ports.tokens.next();
  return commitValidation(ports.store, request.lineage, (fresh) => {
    const binding = bindingOf(fresh, request);
    if (binding.kind === 'refused') {
      return binding;
    }
    const settlement = settleValidation({ capture: fresh.capture, outcome, acknowledgementToken });
    return matchKind(settlement, {
      update: ({ update }) => ({ kind: 'next', update }),
      unchanged: (unchanged) => unchanged,
      exhausted: () => ({ kind: 'refused', reason: 'validator_attempts_exhausted' }),
    });
  });
};

const captured = (commit: ValidationCommit): CaptureValidationOutcome =>
  commit.kind === 'refused' ? commit : { kind: 'captured', record: commit.record };

const runValidator = async (
  ports: ValidationPorts,
  { request, record, reviewer, settled, correction }: ValidationRun,
): Promise<CaptureValidationOutcome> => {
  const prepared = await prepareValidatorPrompt(ports, {
    record,
    fixTarget: settled.fixTarget,
    changedPaths: settled.changedPaths,
    requestHash: request.requestHash,
  });
  if (prepared.kind === 'refused') {
    return prepared;
  }
  const run = await ports.runner.run({ reviewer, role: 'validator', prompt: prepared.prompt });
  if (run.kind === 'failed') {
    return { kind: 'unavailable', reason: run.reason };
  }
  const admission = admitValidatorResult({ raw: run.content, request: prepared.request });
  if (admission.kind === 'rejected') {
    return { kind: 'rejected', rejection: admission };
  }
  if (admission.kind === 'inconclusive') {
    const commit = await commitOutcome(ports, request, {
      kind: 'inconclusive',
      attemptDigest: admission.attemptDigest,
    });
    return commit.kind === 'refused'
      ? commit
      : { kind: 'inconclusive', record: commit.record, reason: admission.reason };
  }
  const { outcome, role } = admission;
  return captured(await commitOutcome(ports, request, { kind: 'verdict', outcome, role, correction }));
};

const settleRun = async (ports: ValidationPorts, run: ValidationRun): Promise<CaptureValidationOutcome> => {
  if (run.settled.nextStatus === 'validating') {
    return runValidator(ports, run);
  }
  return captured(await commitOutcome(ports, run.request, { kind: 'over_budget', correction: run.correction }));
};

export const captureValidation = async (
  ports: ValidationPorts,
  request: ValidationCaptureRequest,
): Promise<CaptureValidationOutcome> => {
  const record = await ports.store.read(request.lineage);
  if (record === undefined) {
    return { kind: 'refused', reason: 'record_missing' };
  }
  const binding = bindingOf(record, request);
  if (binding.kind === 'refused') {
    return binding;
  }
  if (record.capture.validatorAttempts.length >= MAX_VALIDATOR_ATTEMPTS) {
    return { kind: 'refused', reason: 'validator_attempts_exhausted' };
  }
  if (record.reviewer === undefined) {
    return { kind: 'refused', reason: 'reviewer_unavailable' };
  }
  const originalPaths = await readOriginalPaths(ports, record);
  if (typeof originalPaths === 'string') {
    return { kind: 'refused', reason: originalPaths };
  }
  const settled = await settleCorrection(ports, {
    previousTarget: record.target,
    originalPaths,
    budget: record.correctionBudget,
    proposedLines: binding.proposedLines,
    fixFindingIds: record.capture.fixFindingIds,
  });
  if (settled.kind === 'unavailable') {
    return settled;
  }
  if (settled.kind === 'empty_correction') {
    return { kind: 'refused', reason: 'empty_correction' };
  }
  const correction = {
    proposedLines: binding.proposedLines,
    snapshot: settled.fixTarget.identity,
    actualLines: settled.actualLines,
    fixDeltaHash: settled.fixDeltaHash,
  };
  return settleRun(ports, { request, record, reviewer: record.reviewer, settled, correction });
};
