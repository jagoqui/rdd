import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { AGENT_ARGUMENT } from '#review-capture/domain/collect-plan/collect-plan.constants.ts';
import type { PlannedArgument } from '#review-capture/domain/collect-plan/collect-plan.model.ts';

export const agentArguments = ({ agent }: CaptureRecord): ReadonlyArray<PlannedArgument> =>
  agent === undefined ? [] : [{ name: AGENT_ARGUMENT, value: agent }];
