import { REVIEW_CONTRACT_ID } from '#review-start/domain/start-arguments/start-arguments.constants.ts';
import {
  acknowledgementCommand,
  reviewStatusTransition,
} from '#review-start/domain/start-result/execute-transition/build-execute-transitions.ts';
import { REFUSAL_DESCRIPTIONS } from '#review-start/domain/start-result/reason-descriptions.constants.ts';
import type { StartRecord } from '#review-start/domain/start-result/start-record.model.ts';
import {
  REVIEW_LENS_PREFIX,
  START_OPERATION,
  START_SCHEMA_ID,
} from '#review-start/domain/start-result/start-result.constants.ts';
import type {
  DeclinedWire,
  RefusalReasonCode,
  StartedWire,
  StartRefusedWire,
  StartStopWire,
  StopContext,
  StopReasonCode,
} from '#review-start/domain/start-result/start-result.model.ts';
import { toLineageField } from '#review-start/domain/start-result/to-lineage-field/to-lineage-field.ts';
import type {
  DeclinedWireInput,
  StartedWireInput,
} from '#review-start/domain/start-result/to-start-wire/to-start-wire.model.ts';
import { toStopDetail } from '#review-start/domain/start-result/to-stop-detail/to-stop-detail.ts';
import { toStartTargetWire, toTargetWire } from '#review-start/domain/start-result/to-target-wire/to-target-wire.ts';
import { formatTargetEvidence } from '#review-start/domain/target-evidence/format-target-evidence/format-target-evidence.ts';

const ENVELOPE = { schema: START_SCHEMA_ID, contract: REVIEW_CONTRACT_ID, operation: START_OPERATION } as const;

const continuationOf = ({ revision, state }: StartRecord): Pick<StartedWire, 'acknowledgement' | 'next_transition'> => {
  if (state.status === 'approved' && state.acknowledgementToken !== undefined) {
    return {
      acknowledgement: acknowledgementCommand({
        lineage: state.lineage,
        targetIdentity: state.target.identity,
        revision,
        token: state.acknowledgementToken,
      }),
    };
  }
  return state.status === 'reviewing'
    ? {
        next_transition: reviewStatusTransition({
          lineage: state.lineage,
          revision,
          targetEvidence: formatTargetEvidence(state.target),
          ...(state.agent === undefined ? {} : { agent: state.agent }),
        }),
      }
    : {};
};

export const toStartedWire = ({ action, record, changedPaths, reasons }: StartedWireInput): StartedWire => {
  const { state } = record;
  return {
    ...ENVELOPE,
    action,
    lenses_required: state.lenses.length > 0,
    lineage_id: state.lineage,
    revision: record.revision,
    state: state.status === 'approved' ? 'approved' : 'reviewing',
    risk_level: state.tier,
    selected_lenses: state.lenses.map((lens) => `${REVIEW_LENS_PREFIX}${lens}`),
    ...(state.lensesReason === undefined ? {} : { lenses_reason: state.lensesReason }),
    target: toStartTargetWire(state.target),
    changed_files: changedPaths,
    changed_lines: state.changedLines,
    correction_budget: state.correctionBudget,
    risk_reasons: reasons,
    ...(state.escalation === undefined ? {} : { escalation: { item: state.escalation.item, id: state.escalation.id } }),
    consent_channel: state.consentChannel,
    ...continuationOf(record),
  };
};

export const toDeclinedWire = ({ risk, changedPaths, changedLines }: DeclinedWireInput): DeclinedWire => ({
  ...ENVELOPE,
  action: 'declined',
  risk_level: risk,
  changed_files: changedPaths,
  changed_lines: changedLines,
});

export const toStartStopWire = (code: StopReasonCode, context: StopContext): StartStopWire => ({
  ...ENVELOPE,
  action: 'stop',
  reason_code: code,
  ...(context.target === undefined ? {} : { target: toTargetWire(context.target) }),
  ...toLineageField(context.lineage),
  ...(context.revision === undefined ? {} : { revision: context.revision }),
  stop: toStopDetail(code, context),
});

export const toStartRefusedWire = (code: RefusalReasonCode): StartRefusedWire => ({
  ...ENVELOPE,
  action: 'refused',
  reason_code: code,
  description: REFUSAL_DESCRIPTIONS[code],
});
