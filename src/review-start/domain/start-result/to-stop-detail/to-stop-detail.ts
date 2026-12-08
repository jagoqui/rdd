import { STOP_DESCRIPTIONS } from '#review-start/domain/start-result/reason-descriptions.constants.ts';
import type {
  StopContext,
  StopDetailWire,
  StopReasonCode,
} from '#review-start/domain/start-result/start-result.model.ts';

export const toStopDetail = (code: StopReasonCode, { source, continuation, reason }: StopContext): StopDetailWire => ({
  description: STOP_DESCRIPTIONS[code],
  ...(source === undefined ? {} : { source }),
  ...(continuation === undefined ? {} : { continuation }),
  ...(reason === undefined ? {} : { reason }),
});
