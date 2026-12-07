import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import {
  EXPECTED_REVISION_ARGUMENT,
  LINEAGE_ARGUMENT,
  TARGET_ARGUMENT,
} from '#review-capture/domain/collect-plan/collect-plan.constants.ts';
import type { PlannedArgument } from '#review-capture/domain/collect-plan/collect-plan.model.ts';

export const bindingArguments = (record: CaptureRecord): ReadonlyArray<PlannedArgument> => [
  { name: LINEAGE_ARGUMENT, value: record.lineage },
  { name: TARGET_ARGUMENT, value: record.target.identity },
  { name: EXPECTED_REVISION_ARGUMENT, value: record.phaseRevision },
];
