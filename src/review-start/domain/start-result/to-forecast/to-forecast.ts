import {
  COLLECT_DESCRIPTIONS,
  EXECUTE_DESCRIPTIONS,
  STOP_DESCRIPTIONS,
} from '#review-start/domain/start-result/reason-descriptions.constants.ts';
import type {
  CollectReasonCode,
  ExecuteReasonCode,
  ForecastKind,
  ForecastWire,
  StopReasonCode,
} from '#review-start/domain/start-result/start-result.model.ts';

interface ForecastHead {
  readonly execute: ExecuteReasonCode;
  readonly collect: CollectReasonCode;
  readonly stop: StopReasonCode;
}

const DESCRIBE: { readonly [Kind in ForecastKind]: (code: ForecastHead[Kind]) => string } = {
  execute: (code) => EXECUTE_DESCRIPTIONS[code],
  collect: (code) => COLLECT_DESCRIPTIONS[code],
  stop: (code) => STOP_DESCRIPTIONS[code],
};

export const toForecast = <Kind extends ForecastKind>(kind: Kind, code: ForecastHead[Kind]): ForecastWire => ({
  horizon: kind === 'stop' ? 'terminal' : 'partial',
  steps: [{ step: 1, kind, reason_code: code, description: DESCRIBE[kind](code) }],
});
