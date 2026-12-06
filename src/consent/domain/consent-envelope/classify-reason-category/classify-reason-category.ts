import type { ConsentReasonCategory } from '#consent/domain/consent-envelope/consent-catalog/consent-catalog.model.ts';
import { EXECUTION_SIGNALS, SECURITY_SIGNALS } from '#consent/domain/consent-envelope/consent-envelope.constants.ts';
import type { ConsentReasonInput } from '#consent/domain/consent-envelope/consent-envelope.model.ts';
import { readReasonSignal } from '#consent/domain/consent-envelope/read-reason-signal/read-reason-signal.ts';

const isAmong = (signals: ReadonlyArray<string>, signal: string | undefined): boolean =>
  signal !== undefined && signals.includes(signal);

export const classifyReasonCategory = (reasons: ReadonlyArray<ConsentReasonInput>): ConsentReasonCategory => {
  const found = reasons.map((reason) => readReasonSignal(reason));
  if (found.some((signal) => isAmong(SECURITY_SIGNALS, signal))) {
    return 'security';
  }
  return found.some((signal) => isAmong(EXECUTION_SIGNALS, signal)) ? 'execution' : 'behavior';
};
