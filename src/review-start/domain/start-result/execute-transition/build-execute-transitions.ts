import { REVIEW_CONTRACT_ID } from '#review-start/domain/start-arguments/start-arguments.constants.ts';
import type {
  AcknowledgementBinding,
  StatusBinding,
} from '#review-start/domain/start-result/execute-transition/execute-transition.model.ts';
import {
  ACKNOWLEDGE_APPROVED_OPERATION,
  APPROVED_ACKNOWLEDGEMENT_REQUIRED,
  FRESH_TARGET_READY,
  REVIEW_STATUS_REQUIRED,
  START_OPERATION,
  STATUS_OPERATION,
} from '#review-start/domain/start-result/start-result.constants.ts';
import type { ExecuteTransitionWire } from '#review-start/domain/start-result/start-result.model.ts';
import { buildTransition } from '#shared/domain/transition/build-transition/build-transition.ts';
import type { TransitionCommand, TransitionInput } from '#shared/domain/transition/transition.model.ts';

const execute = (
  reasonCode: ExecuteTransitionWire['reason_code'],
  command: TransitionCommand,
): ExecuteTransitionWire => ({ kind: 'execute', reason_code: reasonCode, ...command });

export const freshStartTransition = (startArguments: ReadonlyArray<TransitionInput>): ExecuteTransitionWire =>
  execute(FRESH_TARGET_READY, buildTransition(START_OPERATION, startArguments));

export const reviewStatusTransition = ({
  lineage,
  revision,
  targetEvidence,
  agent,
}: StatusBinding): ExecuteTransitionWire =>
  execute(
    REVIEW_STATUS_REQUIRED,
    buildTransition(STATUS_OPERATION, [
      { name: 'contract', value: REVIEW_CONTRACT_ID },
      ...(agent === undefined ? [] : [{ name: 'agent', value: agent }]),
      { name: 'next-transition', value: 'true' },
      { name: 'lineage', value: lineage },
      { name: 'revision', value: revision },
      { name: 'target-evidence', value: targetEvidence },
    ]),
  );

export const acknowledgementCommand = ({
  lineage,
  targetIdentity,
  revision,
  token,
}: AcknowledgementBinding): TransitionCommand =>
  buildTransition(ACKNOWLEDGE_APPROVED_OPERATION, [
    { name: 'lineage', value: lineage },
    { name: 'target', value: targetIdentity },
    { name: 'expected-revision', value: revision },
    { name: 'token', value: token },
  ]);

export const acknowledgementTransition = (binding: AcknowledgementBinding): ExecuteTransitionWire =>
  execute(APPROVED_ACKNOWLEDGEMENT_REQUIRED, acknowledgementCommand(binding));
