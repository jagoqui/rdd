import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import {
  AGENT_ARGUMENT,
  CAPTURE_LENS_OPERATION,
  CAPTURE_REFUTER_OPERATION,
  EXPECTED_REVISION_ARGUMENT,
  LENS_ARGUMENT,
  LINEAGE_ARGUMENT,
  ORDER_ARGUMENT,
  SUBJECT_HASH_ARGUMENT,
  TARGET_ARGUMENT,
} from '#review-capture/domain/collect-plan/collect-plan.constants.ts';
import type {
  CollectPlan,
  PlannedArgument,
  PlannedInput,
} from '#review-capture/domain/collect-plan/collect-plan.model.ts';
import { computeSlotSubjectHash } from '#review-capture/domain/role-binding/compute-slot-subject-hash/compute-slot-subject-hash.ts';

const bindingArguments = (record: CaptureRecord): ReadonlyArray<PlannedArgument> => [
  { name: LINEAGE_ARGUMENT, value: record.lineage },
  { name: TARGET_ARGUMENT, value: record.target.identity },
  { name: EXPECTED_REVISION_ARGUMENT, value: record.phaseRevision },
];

const agentArguments = ({ agent }: CaptureRecord): ReadonlyArray<PlannedArgument> =>
  agent === undefined ? [] : [{ name: AGENT_ARGUMENT, value: agent }];

const isTaken = ({ capture }: CaptureRecord, lens: string, order: number): boolean =>
  capture.admittedRoles.some((role) => role.role === 'lens' && role.lens === lens && role.order === order) ||
  capture.unachievable.some((slot) => slot.lens === lens && slot.order === order);

const lensInputs = (record: CaptureRecord): ReadonlyArray<PlannedInput> =>
  record.lenses.flatMap((lens, order) =>
    isTaken(record, lens, order)
      ? []
      : [
          {
            role: 'lens' as const,
            lens,
            order,
            operation: CAPTURE_LENS_OPERATION,
            arguments: [
              ...bindingArguments(record),
              { name: LENS_ARGUMENT, value: lens },
              { name: ORDER_ARGUMENT, value: String(order) },
              {
                name: SUBJECT_HASH_ARGUMENT,
                value: computeSlotSubjectHash({
                  lineage: record.lineage,
                  phaseRevision: record.phaseRevision,
                  targetIdentity: record.target.identity,
                  lens,
                  order,
                }),
              },
              ...agentArguments(record),
            ],
          },
        ],
  );

const planReviewing = (record: CaptureRecord): CollectPlan => {
  const { phaseRevision, capture } = record;
  const inputs = lensInputs(record);
  if (inputs.length > 0) {
    return { kind: 'collect', reason: 'reviewer_results_required', phaseRevision, inputs };
  }
  const admitted = capture.admittedRoles.filter(({ role }) => role === 'lens').length;
  if (admitted < record.lenses.length) {
    return { kind: 'stop', reason: 'unachievable_lens_slot', phaseRevision };
  }
  if (capture.admittedRoles.some(({ role }) => role === 'refuter')) {
    return { kind: 'stop', reason: 'native_stop_required', phaseRevision };
  }
  return {
    kind: 'collect',
    reason: 'provider_refuter_required',
    phaseRevision,
    inputs: [
      {
        role: 'refuter',
        operation: CAPTURE_REFUTER_OPERATION,
        arguments: [...bindingArguments(record), ...agentArguments(record)],
      },
    ],
  };
};

export const planCollect = (record: CaptureRecord): CollectPlan | undefined =>
  record.status === 'reviewing' ? planReviewing(record) : undefined;
