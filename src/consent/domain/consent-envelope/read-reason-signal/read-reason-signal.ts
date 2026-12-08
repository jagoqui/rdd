import { SIGNAL_DETAIL_PATTERN } from '#consent/domain/consent-envelope/consent-envelope.constants.ts';
import type { ConsentReasonInput } from '#consent/domain/consent-envelope/consent-envelope.model.ts';

export const readReasonSignal = ({ detail }: ConsentReasonInput): string | undefined =>
  detail === undefined ? undefined : SIGNAL_DETAIL_PATTERN.exec(detail)?.[1];
