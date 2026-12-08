import { UNKNOWN_VERB, VERB_NAME } from '#telemetry/domain/reason-code/reason-code.constants.ts';

// The caller names the verb from its own closed table; a name that is not shaped like one is reported as `unknown`.
export const toVerbName = (verb: string): string => (VERB_NAME.test(verb) ? verb : UNKNOWN_VERB);
