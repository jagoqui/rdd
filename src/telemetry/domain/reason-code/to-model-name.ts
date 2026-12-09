import { MODEL_NAME, UNKNOWN_MODEL } from '#telemetry/domain/reason-code/reason-code.constants.ts';

export const toModelName = (model: string): string => (MODEL_NAME.test(model) ? model : UNKNOWN_MODEL);
