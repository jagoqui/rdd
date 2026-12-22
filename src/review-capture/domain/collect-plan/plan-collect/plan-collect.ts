import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { agentArguments } from '#review-capture/domain/collect-plan/agent-arguments/agent-arguments.ts';
import { bindingArguments } from '#review-capture/domain/collect-plan/binding-arguments/binding-arguments.ts';
import {
  CAPTURE_LENS_OPERATION,
  CAPTURE_REFUTER_OPERATION,
  LENS_ARGUMENT,
  ORDER_ARGUMENT,
  SUBJECT_HASH_ARGUMENT,
} from '#review-capture/domain/collect-plan/collect-plan.constants.ts';
import type { CollectPlan, PlannedInput } from '#review-capture/domain/collect-plan/collect-plan.model.ts';
import { planCorrection } from '#review-capture/domain/collect-plan/plan-correction/plan-correction.ts';
import { computeSlotSubjectHash } from '#review-capture/domain/role-binding/compute-slot-subject-hash/compute-slot-subject-hash.ts';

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

const PLANNERS: Readonly<Partial<Record<CaptureRecord['status'], (record: CaptureRecord) => CollectPlan | undefined>>> =
  { reviewing: planReviewing, correction_required: planCorrection };

export const planCollect = (record: CaptureRecord): CollectPlan | undefined => PLANNERS[record.status]?.(record);
