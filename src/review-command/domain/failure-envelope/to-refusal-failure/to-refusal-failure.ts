import { REFUSAL_REASONS } from '#review-command/domain/failure-envelope/failure-envelope.constants.ts';
import type {
  FailureCode,
  FailureEnvelope,
  RefusalFailureRequest,
} from '#review-command/domain/failure-envelope/failure-envelope.model.ts';
import { toFailureEnvelope } from '#review-command/domain/failure-envelope/to-failure-envelope/to-failure-envelope.ts';

const codeOfReason = (reason: string): FailureCode =>
  REFUSAL_REASONS.find((known) => known === reason) ?? 'internal_error';

// A refusal reason is a typed code from a use case; anything else is a defect, never echoed to the caller.
export const toRefusalFailure = ({ operation, reason, field, lineage }: RefusalFailureRequest): FailureEnvelope =>
  toFailureEnvelope({
    operation,
    code: codeOfReason(reason),
    ...(field === undefined ? {} : { detail: field }),
    ...(lineage === undefined ? {} : { lineage }),
  });
