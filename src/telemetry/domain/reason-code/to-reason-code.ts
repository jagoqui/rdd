import { REASON_CODE, REASON_FIELDS } from '#telemetry/domain/reason-code/reason-code.constants.ts';

// Reads the typed stop or failure code off a verb result body. Anything that is not shaped like a code is dropped, so a
// body that ever carried text could not leak it through telemetry.
export const toReasonCode = (body: object): string | undefined => {
  for (const field of REASON_FIELDS) {
    const value: unknown = Reflect.get(body, field);
    if (typeof value === 'string' && REASON_CODE.test(value)) {
      return value;
    }
  }
  return undefined;
};
