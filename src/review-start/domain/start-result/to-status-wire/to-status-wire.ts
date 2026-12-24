import { REFUSAL_DESCRIPTIONS } from '#review-start/domain/start-result/reason-descriptions.constants.ts';
import type { ReviewedTarget } from '#review-start/domain/start-result/start-record.model.ts';
import { STATUS_SCHEMA_ID } from '#review-start/domain/start-result/start-result.constants.ts';
import type {
  ExecuteTransitionWire,
  RefusalReasonCode,
  StatusExecuteWire,
  StatusRefusedWire,
  StatusStopWire,
  StopContext,
  StopReasonCode,
} from '#review-start/domain/start-result/start-result.model.ts';
import { toForecast } from '#review-start/domain/start-result/to-forecast/to-forecast.ts';
import { toLineageField } from '#review-start/domain/start-result/to-lineage-field/to-lineage-field.ts';
import { toStopDetail } from '#review-start/domain/start-result/to-stop-detail/to-stop-detail.ts';
import { toTargetWire } from '#review-start/domain/start-result/to-target-wire/to-target-wire.ts';

export const toStatusExecuteWire = (
  target: ReviewedTarget,
  transition: ExecuteTransitionWire,
  bound?: { readonly lineage: string; readonly revision: string },
): StatusExecuteWire => ({
  schema: STATUS_SCHEMA_ID,
  action: 'execute',
  reason_code: transition.reason_code,
  target: toTargetWire(target),
  ...(bound === undefined ? {} : { lineage_id: bound.lineage, revision: bound.revision }),
  forecast: toForecast('execute', transition.reason_code),
  next_transition: transition,
});

export const toStatusStopWire = (code: StopReasonCode, context: StopContext): StatusStopWire => ({
  schema: STATUS_SCHEMA_ID,
  action: 'stop',
  reason_code: code,
  ...(context.target === undefined ? {} : { target: toTargetWire(context.target) }),
  ...toLineageField(context.lineage),
  ...(context.revision === undefined ? {} : { revision: context.revision }),
  forecast: toForecast('stop', code),
  stop: toStopDetail(code, context),
});

export const toStatusRefusedWire = (code: RefusalReasonCode): StatusRefusedWire => ({
  schema: STATUS_SCHEMA_ID,
  action: 'refused',
  reason_code: code,
  description: REFUSAL_DESCRIPTIONS[code],
});
