import { COLLECT_ACTION } from '#review-start/domain/start-result/collect-transition/collect-transition.constants.ts';
import type {
  CollectBinding,
  CollectInputSpec,
} from '#review-start/domain/start-result/collect-transition/collect-transition.model.ts';
import { STATUS_SCHEMA_ID } from '#review-start/domain/start-result/start-result.constants.ts';
import type {
  CollectInputWire,
  CollectReasonCode,
  StatusCollectWire,
} from '#review-start/domain/start-result/start-result.model.ts';
import { toForecast } from '#review-start/domain/start-result/to-forecast/to-forecast.ts';
import { toTargetWire } from '#review-start/domain/start-result/to-target-wire/to-target-wire.ts';
import { buildTransition } from '#shared/domain/transition/build-transition/build-transition.ts';

const toInputWire = ({ role, lens, order, operation, arguments: inputs }: CollectInputSpec): CollectInputWire => ({
  role,
  ...(lens === undefined ? {} : { lens }),
  ...(order === undefined ? {} : { order }),
  ...buildTransition(operation, inputs),
});

export const buildCollectTransition = (
  reasonCode: CollectReasonCode,
  { target, lineage, revision }: CollectBinding,
  inputs: ReadonlyArray<CollectInputSpec>,
): StatusCollectWire => ({
  schema: STATUS_SCHEMA_ID,
  action: COLLECT_ACTION,
  reason_code: reasonCode,
  lineage_id: lineage,
  revision,
  target: toTargetWire(target),
  forecast: toForecast('collect', reasonCode),
  inputs: inputs.map(toInputWire),
});
