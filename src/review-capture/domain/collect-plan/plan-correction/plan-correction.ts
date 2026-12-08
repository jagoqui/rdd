import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { agentArguments } from '#review-capture/domain/collect-plan/agent-arguments/agent-arguments.ts';
import { bindingArguments } from '#review-capture/domain/collect-plan/binding-arguments/binding-arguments.ts';
import {
  CAPTURE_CORRECTION_PLAN_OPERATION,
  CAPTURE_VALIDATION_OPERATION,
  REQUEST_HASH_ARGUMENT,
} from '#review-capture/domain/collect-plan/collect-plan.constants.ts';
import type { CollectPlan, PlannedInput } from '#review-capture/domain/collect-plan/collect-plan.model.ts';
import { planRequestHash } from '#review-capture/domain/correction-plan/plan-request-hash/plan-request-hash.ts';
import { MAX_VALIDATOR_ATTEMPTS } from '#review-capture/domain/reduction/settle-validation/settle-validation.constants.ts';

const inputOf = (record: CaptureRecord, requestHash: string): PlannedInput => ({
  role: record.capture.correction === undefined ? 'correction_plan' : 'validator',
  operation: record.capture.correction === undefined ? CAPTURE_CORRECTION_PLAN_OPERATION : CAPTURE_VALIDATION_OPERATION,
  arguments: [
    ...bindingArguments(record),
    { name: REQUEST_HASH_ARGUMENT, value: requestHash },
    ...agentArguments(record),
  ],
});

const reasonOf = ({
  capture,
}: CaptureRecord):
  | 'correction_plan_required'
  | 'targeted_validation_required'
  | 'targeted_validation_inconclusive_recapture_required' => {
  if (capture.correction === undefined) {
    return 'correction_plan_required';
  }
  return capture.validatorAttempts.length === 0
    ? 'targeted_validation_required'
    : 'targeted_validation_inconclusive_recapture_required';
};

export const planCorrection = (record: CaptureRecord): CollectPlan => {
  const { phaseRevision, capture } = record;
  const requestHash = planRequestHash(record);
  if (requestHash === undefined) {
    return { kind: 'stop', reason: 'correction_request_unavailable', phaseRevision };
  }
  if (capture.validatorAttempts.length >= MAX_VALIDATOR_ATTEMPTS) {
    return { kind: 'stop', reason: 'captured_artifacts_unverifiable', phaseRevision };
  }
  return { kind: 'collect', reason: reasonOf(record), phaseRevision, inputs: [inputOf(record, requestHash)] };
};
